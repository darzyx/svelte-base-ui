<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { createUnmountAfterClose } from '../../internals/createUnmountAfterClose.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    activeElement,
    contains,
    createFloatingNodeId,
    FloatingNode,
    FloatingTree,
    FloatingTreeStore,
    useFloatingParentNodeId,
    useFloatingTree,
    type FloatingRootStore,
  } from '../../floating/index.js';
  import {
    setNavigationMenuRootContext,
    setNavigationMenuTreeContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type {
    NavigationMenuActivationDirection,
    NavigationMenuRootChangeEventDetails,
    NavigationMenuRootChangeEventReason,
    NavigationMenuRootProps,
    NavigationMenuRootState,
  } from '../types.js';

  const blockedReturnFocusReasons = new Set<string>([
    REASONS.triggerHover,
    REASONS.outsidePress,
    REASONS.focusOut,
  ]);

  let {
    value = $bindable<Value | null | undefined>(),
    defaultValue = null,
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

  const generatedId = $props.id();
  const parentNodeId = useFloatingParentNodeId();
  const parentRootContext = useNavigationMenuRootContext(true);
  const existingTree = useFloatingTree();
  const nested = parentRootContext !== null;

  const valueState = createControllableState<Value | null>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'NavigationMenu',
    state: 'value',
  });

  const open = $derived(valueState.current != null);

  let closeReason: NavigationMenuRootChangeEventReason | undefined;
  const rootRef: { current: HTMLElement | null } = { current: null };
  let currentContentElement = $state.raw<HTMLDivElement | null>(null);
  const currentContentRef: { current: HTMLDivElement | null } = {
    get current() {
      return currentContentElement;
    },
    set current(el: HTMLDivElement | null) {
      currentContentElement = el;
    },
  };
  const beforeInsideRef: { current: HTMLSpanElement | null } = { current: null };
  const afterInsideRef: { current: HTMLSpanElement | null } = { current: null };
  const beforeOutsideRef: { current: HTMLSpanElement | null } = { current: null };
  const afterOutsideRef: { current: HTMLSpanElement | null } = { current: null };
  const prevTriggerElementRef: { current: Element | null | undefined } = { current: null };

  let positionerElement = $state.raw<HTMLElement | null>(null);
  let popupElement = $state.raw<HTMLElement | null>(null);
  let viewportElement = $state.raw<HTMLElement | null>(null);
  let viewportTargetElement = $state.raw<HTMLElement | null>(null);
  let activationDirection = $state<NavigationMenuActivationDirection>(null);
  let floatingRootContext = $state.raw<FloatingRootStore | undefined>(undefined);
  let viewportInert = $state(false);
  let preventUnmountOnClose = $state(false);

  const floatingTreeRoot = new FloatingTreeStore();

  const unmountLifecycle = createUnmountAfterClose({
    open: () => open,
    getElement: () => popupElement,
    preventUnmountOnClose: () => preventUnmountOnClose,
    setPreventUnmountOnClose: (val) => {
      preventUnmountOnClose = val;
    },
    onUnmount() {
      const doc = ownerDocument(rootRef.current);
      const activeEl = activeElement(doc);

      const isReturnFocusBlocked = closeReason ? blockedReturnFocusReasons.has(closeReason) : false;

      if (
        !isReturnFocusBlocked &&
        isHTMLElement(prevTriggerElementRef.current) &&
        (activeEl === ownerDocument(popupElement).body || contains(popupElement, activeEl)) &&
        popupElement
      ) {
        prevTriggerElementRef.current.focus({ preventScroll: true });
        prevTriggerElementRef.current = undefined;
      }

      onOpenChangeComplete?.(false);
      activationDirection = null;
      floatingRootContext = undefined;

      currentContentRef.current = null;
      closeReason = undefined;
    },
  });

  // The viewport target may be the animated element instead of the popup.
  createOpenChangeComplete({
    enabled: () => unmountLifecycle.mounted && !open && !unmountLifecycle.preventUnmountingOnClose,
    open: () => open,
    getElement: () => viewportTargetElement,
    onComplete() {
      if (!open) {
        unmountLifecycle.forceUnmount();
      }
    },
  });

  $effect(() => {
    void valueState.current;
    viewportInert = false;
  });

  function setValue(
    nextValue: any,
    eventDetails: Omit<NavigationMenuRootChangeEventDetails, 'preventUnmountOnClose'>,
  ): void {
    if (nextValue == null) {
      closeReason = eventDetails.reason;
    }

    const changeEventDetails = eventDetails as NavigationMenuRootChangeEventDetails;
    // Navigation Menu only takes the request from `onValueChange` itself, not after an `await`.
    let unmountPrevented = false;
    changeEventDetails.preventUnmountOnClose = () => {
      unmountPrevented = true;
    };

    const currentVal = untrack(() => valueState.current);
    if (nextValue !== currentVal) {
      onValueChange?.(nextValue, changeEventDetails);
    }

    if (eventDetails.isCanceled) {
      return;
    }

    if (nextValue == null) {
      // A redundant close (for example the trigger's blur after an imperative close) skips
      // `onValueChange`, so it can't opt out again and must not discard the recorded opt-out.
      if (currentVal != null) {
        preventUnmountOnClose = unmountPrevented;
      }
      activationDirection = null;
      floatingRootContext = undefined;
    }

    valueState.set(nextValue);

    if (parentRootContext && nextValue == null && eventDetails.reason === REASONS.linkPress) {
      parentRootContext.setValue(null, eventDetails);
    }
  }

  const nodeId = createFloatingNodeId(
    `${generatedId}-node`,
    existingTree ? undefined : floatingTreeRoot,
  );

  setNavigationMenuTreeContext(nodeId);

  const contextActivationDirection = $derived(open ? activationDirection : null);

  setNavigationMenuRootContext({
    get open() {
      return open;
    },
    get value() {
      return valueState.current;
    },
    setValue,
    get mounted() {
      return unmountLifecycle.mounted;
    },
    get transitionStatus() {
      return unmountLifecycle.transitionStatus;
    },
    get positionerElement() {
      return positionerElement;
    },
    setPositionerElement(el) {
      untrack(() => {
        positionerElement = el;
      });
    },
    get popupElement() {
      return popupElement;
    },
    setPopupElement(el) {
      untrack(() => {
        popupElement = el;
      });
    },
    get viewportElement() {
      return viewportElement;
    },
    setViewportElement(el) {
      untrack(() => {
        viewportElement = el;
      });
    },
    get viewportTargetElement() {
      return viewportTargetElement;
    },
    setViewportTargetElement(el) {
      untrack(() => {
        viewportTargetElement = el;
      });
    },
    get activationDirection() {
      return contextActivationDirection;
    },
    setActivationDirection(dir) {
      untrack(() => {
        activationDirection = dir;
      });
    },
    get floatingRootContext() {
      return floatingRootContext;
    },
    setFloatingRootContext(ctx) {
      untrack(() => {
        floatingRootContext = ctx;
      });
    },
    currentContentRef,
    get nested() {
      return nested;
    },
    rootRef,
    beforeInsideRef,
    afterInsideRef,
    beforeOutsideRef,
    afterOutsideRef,
    prevTriggerElementRef,
    get delay() {
      return delay;
    },
    get closeDelay() {
      return closeDelay;
    },
    get orientation() {
      return orientation;
    },
    get viewportInert() {
      return viewportInert;
    },
    setViewportInert(val) {
      untrack(() => {
        viewportInert = val;
      });
    },
    get onOpenChangeComplete() {
      return onOpenChangeComplete;
    },
  });

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    rootRef.current = node;
    return () => {
      if (rootRef.current === node) {
        rootRef.current = null;
      }
    };
  };

  export function close(): void {
    setValue(null, createChangeEventDetails(REASONS.imperativeAction));
  }

  export function unmount(): void {
    unmountLifecycle.forceUnmount();
  }

  const componentState = $derived<NavigationMenuRootState>({
    open,
    nested,
  });

  const renderProps = $derived([restProps]);
</script>

{#if existingTree || parentNodeId != null}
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
