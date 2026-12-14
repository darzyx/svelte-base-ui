<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import {
    attachPreventUnmountOnClose,
    PATIENT_CLICK_THRESHOLD,
  } from '../../utils/popups/popupOpenState.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    activeElement,
    contains,
    createDismiss,
    createFloatingNodeId,
    FloatingNode,
    FloatingRootStore,
    FloatingTree,
    FloatingTreeStore,
    getNextTabbable,
    useFloatingTree,
  } from '../../floating/index.js';
  import {
    setNavigationMenuRootContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type {
    NavigationMenuActivationDirection,
    NavigationMenuRootChangeEventDetails,
    NavigationMenuRootChangeEventReason,
    NavigationMenuRootProps,
    NavigationMenuRootState,
  } from '../types.js';

  let {
    value = $bindable<Value>(),
    defaultValue = null as Value,
    onValueChange,
    onOpenChangeComplete,
    delay = 50,
    closeDelay = 50,
    orientation = 'horizontal',
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuRootProps<Value> = $props();

  const generatedPopupId = $props.id();
  const parentRoot = useNavigationMenuRootContext(true);
  const existingTree = useFloatingTree();
  const nested = parentRoot !== null;

  const valueState = createControllableState<Value>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'NavigationMenu',
    state: 'value',
  });

  const open = $derived(valueState.current != null);

  const blockedReturnFocusReasons = new Set<string>([
    REASONS.triggerHover,
    REASONS.outsidePress,
    REASONS.focusOut,
  ]);

  let rootElement = $state.raw<HTMLElement | null>(null);
  let popupElement = $state.raw<HTMLElement | null>(null);
  let positionerElement = $state.raw<HTMLElement | null>(null);
  let viewportElement = $state.raw<HTMLElement | null>(null);
  let activeTriggerElement = $state.raw<HTMLElement | null>(null);
  let activationDirection = $state<NavigationMenuActivationDirection>(null);
  let preventUnmountingOnClose = $state(false);
  let floatingInteractionProps = $state.raw<Record<string, any>>({});
  let closeReason: NavigationMenuRootChangeEventReason | undefined;

  const triggers = new Map<any, HTMLElement>();
  const openTimer = new Timeout();
  const closeTimer = new Timeout();
  const stickIfOpenTimer = new Timeout();
  let stickIfOpen = false;
  const floatingTreeRoot = new FloatingTreeStore();

  let unmountLifecycle: ReturnType<typeof createUnmountAfterClose>;

  function setValue(
    nextValue: any,
    reason: NavigationMenuRootChangeEventReason,
    event?: Event,
    triggerEl?: HTMLElement | null,
  ): void {
    openTimer.clear();
    closeTimer.clear();

    const rawDetails = createChangeEventDetails(reason, event, triggerEl ?? undefined);
    const shouldPreventUnmount = attachPreventUnmountOnClose(rawDetails);
    const details = rawDetails as NavigationMenuRootChangeEventDetails;

    onValueChange?.(nextValue, details);
    if (details.isCanceled) {
      return;
    }

    const prevTrigger = activeTriggerElement;
    const nextTrigger = triggerEl ?? (nextValue != null ? (triggers.get(nextValue) ?? null) : null);

    if (nextValue != null && prevTrigger && nextTrigger && prevTrigger !== nextTrigger) {
      const prevRect = prevTrigger.getBoundingClientRect();
      const nextRect = nextTrigger.getBoundingClientRect();
      if (orientation === 'horizontal') {
        activationDirection = nextRect.left >= prevRect.left ? 'right' : 'left';
      } else {
        activationDirection = nextRect.top >= prevRect.top ? 'down' : 'up';
      }
    } else if (nextValue == null) {
      closeReason = reason;
      if (shouldPreventUnmount()) {
        preventUnmountingOnClose = true;
      }
    } else {
      closeReason = undefined;
      preventUnmountingOnClose = false;
      activationDirection = null;
    }

    if (nextTrigger) {
      activeTriggerElement = nextTrigger;
      floatingRootContext.setDomReferenceElement(nextTrigger);
    }

    if (reason === REASONS.triggerHover && nextValue != null) {
      stickIfOpen = true;
      stickIfOpenTimer.start(PATIENT_CLICK_THRESHOLD, () => {
        stickIfOpen = false;
      });
    } else if (nextValue == null) {
      stickIfOpen = false;
      stickIfOpenTimer.clear();
    }

    floatingRootContext.dispatchOpenChange(nextValue != null, details);
    valueState.set(nextValue);
  }

  const floatingRootContext = new FloatingRootStore({
    open: () => open,
    transitionStatus: () => unmountLifecycle.transitionStatus,
    floatingId: () => generatedPopupId,
    nested,
    syncOnly: true,
    onOpenChange(nextOpen, details) {
      if (!nextOpen) {
        setValue(null, (details.reason as NavigationMenuRootChangeEventReason) ?? REASONS.none, details.event);
      }
    },
  });

  unmountLifecycle = createUnmountAfterClose({
    open: () => open,
    getElement: () => popupElement ?? viewportElement,
    preventUnmountOnClose: () => preventUnmountingOnClose,
    setPreventUnmountOnClose: (val) => {
      preventUnmountingOnClose = val;
    },
    onUnmount() {
      const doc = ownerDocument(rootElement ?? popupElement);
      const activeEl = activeElement(doc);
      const isReturnFocusBlocked = closeReason ? blockedReturnFocusReasons.has(closeReason) : false;

      if (
        !isReturnFocusBlocked &&
        isHTMLElement(activeTriggerElement) &&
        (activeEl === doc.body || contains(popupElement, activeEl))
      ) {
        activeTriggerElement.focus({ preventScroll: true });
      }

      closeReason = undefined;
      activationDirection = null;
      onOpenChangeComplete?.(false);
    },
  });

  $effect(() => () => {
    openTimer.clear();
    closeTimer.clear();
    stickIfOpenTimer.clear();
  });

  $effect.pre(() => {
    if (!unmountLifecycle.mounted) return;
    if (positionerElement) {
      floatingRootContext.setFloatingElement(positionerElement);
    }
    if (activeTriggerElement) {
      floatingRootContext.setDomReferenceElement(activeTriggerElement);
    }
  });

  const dismiss = createDismiss(floatingRootContext, {
    enabled: () => open,
    outsidePressEvent: () => ({ mouse: 'sloppy', touch: 'sloppy' }),
    externalTree: existingTree ? undefined : floatingTreeRoot,
  });

  $effect.pre(() => {
    floatingInteractionProps = dismiss().floating ?? {};
  });

  const nodeId = createFloatingNodeId(
    `${generatedPopupId}-node`,
    existingTree ? undefined : floatingTreeRoot,
  );

  setNavigationMenuRootContext({
    get value() {
      return valueState.current;
    },
    get open() {
      return open;
    },
    get mounted() {
      return unmountLifecycle.mounted;
    },
    get transitionStatus() {
      return unmountLifecycle.transitionStatus;
    },
    get nested() {
      return nested;
    },
    get orientation() {
      return orientation;
    },
    get delay() {
      return delay;
    },
    get closeDelay() {
      return closeDelay;
    },
    get activationDirection() {
      return activationDirection;
    },
    get floatingRootContext() {
      return floatingRootContext;
    },
    get floatingInteractionProps() {
      return floatingInteractionProps;
    },
    get activeTriggerElement() {
      return activeTriggerElement;
    },
    get popupElement() {
      return popupElement;
    },
    get positionerElement() {
      return positionerElement;
    },
    get viewportElement() {
      return viewportElement;
    },
    get popupId() {
      return generatedPopupId;
    },
    get stickIfOpen() {
      return stickIfOpen;
    },
    get rootElement() {
      return rootElement;
    },
    get onOpenChangeComplete() {
      return onOpenChangeComplete;
    },
    setValue,
    scheduleOpen(val, triggerEl, event) {
      closeTimer.clear();
      if (open || delay <= 0) {
        setValue(val, REASONS.triggerHover, event, triggerEl);
      } else {
        openTimer.start(delay, () => {
          setValue(val, REASONS.triggerHover, event, triggerEl);
        });
      }
    },
    scheduleClose(event) {
      openTimer.clear();
      if (closeDelay <= 0) {
        setValue(null, REASONS.triggerHover, event);
      } else {
        closeTimer.start(closeDelay, () => {
          setValue(null, REASONS.triggerHover, event);
        });
      }
    },
    cancelTimers() {
      openTimer.clear();
      closeTimer.clear();
    },
    setPopupElement(el) {
      untrack(() => {
        popupElement = el;
      });
    },
    setPositionerElement(el) {
      untrack(() => {
        positionerElement = el;
      });
    },
    setViewportElement(el) {
      untrack(() => {
        viewportElement = el;
      });
    },
    registerTrigger(val, el) {
      triggers.set(val, el);
      untrack(() => {
        if (valueState.current === val) {
          activeTriggerElement = el;
          floatingRootContext.setDomReferenceElement(el);
        }
      });
      return () => {
        if (triggers.get(val) === el) {
          triggers.delete(val);
        }
      };
    },
    focusTriggerNext() {
      const triggerEl = activeTriggerElement;
      if (!triggerEl) return;
      // Skip the trigger's own FocusGuard sibling when locating the next tabbable element
      let next = getNextTabbable(triggerEl);
      while (next && next.hasAttribute('data-base-ui-focus-guard')) {
        next = getNextTabbable(next);
      }
      setValue(null, REASONS.focusOut);
      if (next && next.isConnected) {
        next.focus();
      }
    },
  });

  function onfocusout(event: FocusEvent): void {
    if (!open) return;
    const next = event.relatedTarget as Element | null;
    if (!next) return;
    if (contains(rootElement, next) || contains(popupElement, next) || contains(positionerElement, next)) {
      return;
    }
    setValue(null, REASONS.focusOut, event);
  }

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      rootElement = node;
    });
    return () => {
      untrack(() => {
        if (rootElement === node) {
          rootElement = null;
        }
      });
    };
  };

  export function close(): void {
    setValue(null, REASONS.imperativeAction);
  }

  export function unmount(): void {
    unmountLifecycle.forceUnmount();
  }

  const componentState = $derived<NavigationMenuRootState>({
    open,
    nested,
  });

  const renderProps = $derived([
    {
      'data-orientation': orientation,
      onfocusout,
    },
    restProps,
  ]);
</script>

{#if existingTree}
  <FloatingNode id={nodeId}>
    <Render
      defaultTagName={nested ? 'div' : 'nav'}
      {render}
      state={componentState}
      class={classProp}
      style={styleProp}
      bind:ref
      attachment={rootAttachment}
      props={renderProps}
    >
      {@render children?.()}
    </Render>
  </FloatingNode>
{:else}
  <FloatingTree externalTree={floatingTreeRoot}>
    <FloatingNode id={nodeId}>
      <Render
        defaultTagName={nested ? 'div' : 'nav'}
        {render}
        state={componentState}
        class={classProp}
        style={styleProp}
        bind:ref
        attachment={rootAttachment}
        props={renderProps}
      >
        {@render children?.()}
      </Render>
    </FloatingNode>
  </FloatingTree>
{/if}
