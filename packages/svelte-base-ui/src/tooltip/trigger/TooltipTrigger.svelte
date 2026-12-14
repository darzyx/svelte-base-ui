<script lang="ts" generics="Payload = unknown">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import {
    closest,
    contains,
    createDelayGroup,
    createFocus,
    createHoverReferenceInteraction,
    getDelay,
    getTarget,
    type HoverInteraction,
    isMouseLikePointerType,
    safePolygon,
    TRIGGER_DISABLED_ATTR,
  } from '../../floating/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { REASONS } from '../../internals/reasons.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { useTooltipProviderContext } from '../provider/TooltipProviderContext.svelte.js';
  import { useTooltipRootContext } from '../root/TooltipContext.svelte.js';
  import type { TooltipStore } from '../store/TooltipStore.svelte.js';
  import type { TooltipTriggerProps, TooltipTriggerState } from '../types.js';

  const OPEN_DELAY = 600;
  const TOOLTIP_TRIGGER_IDENTIFIER = 'data-base-ui-tooltip-trigger';

  function getTargetElement(event: Event): Element | null {
    const target = getTarget(event);
    return isElement(target) ? target : null;
  }

  const triggerStateMapping: StateAttributesMapping<TooltipTriggerState> = {
    open(value) {
      return value ? { 'data-popup-open': '' } : null;
    },
  };

  let {
    id: idProp,
    delay: delayProp,
    closeDelay: closeDelayProp,
    closeOnClick = true,
    disabled: disabledProp,
    handle,
    payload,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: TooltipTriggerProps<Payload> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const contextStore = useTooltipRootContext<Payload>(true);
  const providerContext = useTooltipProviderContext();

  const store = $derived.by<TooltipStore<Payload>>(() => {
    if (handle) {
      return handle.store;
    }
    if (contextStore) {
      return contextStore;
    }
    throw new Error(
      'Base UI: <Tooltip.Trigger> must be either used within a <Tooltip.Root> component or provided with a handle.',
    );
  });

  let triggerElement = $state.raw<HTMLElement | null>(null);
  const disabled = $derived(disabledProp ?? store.disabled);

  const isTriggerActive = $derived(
    store.activeTriggerId != null
      ? store.activeTriggerId === id
      : store.activeTriggerElement != null && store.activeTriggerElement === triggerElement,
  );
  const isOpenedByThisTrigger = $derived(store.open && isTriggerActive);
  const isMountedByThisTrigger = $derived(store.mounted && isTriggerActive);

  const delayGroup = createDelayGroup(() => store.floatingRootContext, {
    open: () => isOpenedByThisTrigger,
  });

  $effect.pre(() => {
    if (isOpenedByThisTrigger || isMountedByThisTrigger || store.context.triggerElements.size <= 1) {
      store.setIsInstantPhase(delayGroup.isInstantPhase);
    }
  });

  let isNestedTriggerHovered = false;
  const nestedTriggerOpenTimeout = Timeout.create();
  let pointerType: string | undefined = undefined;

  $effect.pre(() => {
    const el = triggerElement;
    if (!el) {
      return undefined;
    }
    return store.registerTrigger(id, el, untrack(() => payload));
  });

  $effect.pre(() => {
    store.updateTriggerPayload(id, payload);
  });

  $effect.pre(() => {
    if (isMountedByThisTrigger) {
      store.setCloseOnClick(closeOnClick);
      store.setCloseDelay(getCloseDelay);
    }
  });

  function getOpenDelay(): number {
    if (delayGroup.hasProvider && delayGroup.activeIdRef.current != null) {
      return 0;
    }
    return delayProp ?? providerContext?.delay ?? OPEN_DELAY;
  }

  function getCloseDelay(): number {
    if (closeDelayProp == null && delayGroup.hasProvider) {
      return getDelay(delayGroup.delayRef.current, 'close') ?? 0;
    }
    return closeDelayProp ?? 0;
  }

  function isEnabledNestedTriggerTarget(target: Element | null): boolean {
    const triggerEl = triggerElement;
    if (!triggerEl || !target) {
      return false;
    }

    const nearestTrigger = closest(target, `[${TOOLTIP_TRIGGER_IDENTIFIER}]`);
    return (
      nearestTrigger !== null && nearestTrigger !== triggerEl && contains(triggerEl, nearestTrigger)
    );
  }

  function detectNestedTriggerHover(target: Element | null): boolean {
    const nestedTriggerHovered = isEnabledNestedTriggerTarget(target);

    isNestedTriggerHovered = nestedTriggerHovered;
    if (nestedTriggerHovered) {
      const hoverInteraction = (
        store.floatingRootContext.context.dataRef.current as {
          hoverInteractionState?: HoverInteraction | undefined;
        }
      ).hoverInteractionState;
      if (hoverInteraction) {
        hoverInteraction.openChangeTimeout.clear();
        hoverInteraction.restTimeout.clear();
        hoverInteraction.restTimeoutPending = false;
      }
      nestedTriggerOpenTimeout.clear();
    }
    return nestedTriggerHovered;
  }

  const hoverRef = createHoverReferenceInteraction(() => store.floatingRootContext, {
    enabled: () => !disabled,
    move: () => false,
    restMs: () => getOpenDelay,
    delay: () => () => ({ close: getCloseDelay() }),
    handleClose: () =>
      !store.disableHoverablePopup && store.trackCursorAxis !== 'both' ? safePolygon() : null,
    getTriggerElement: () => triggerElement,
    isActiveTrigger: () => isTriggerActive || store.context.triggerElements.size <= 1,
    isClosing: () => store.transitionStatus === 'ending',
    shouldOpen: () => !isNestedTriggerHovered,
    mouseOnly: () => true,
  });

  const focus = createFocus(() => store.floatingRootContext, {
    enabled: () => !disabled,
  });

  function handleNestedTriggerHover(event: MouseEvent): void {
    const wasNestedTriggerHovered = isNestedTriggerHovered;
    const target = getTargetElement(event);
    const nestedTriggerHovered = detectNestedTriggerHover(target);
    const triggerEl = triggerElement;
    const targetInsideTrigger = Boolean(triggerEl && target && contains(triggerEl, target));

    if (
      nestedTriggerHovered &&
      store.open &&
      store.lastOpenChangeReason === REASONS.triggerHover
    ) {
      store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
      return;
    }

    if (
      wasNestedTriggerHovered &&
      !nestedTriggerHovered &&
      targetInsideTrigger &&
      !disabled &&
      !store.open &&
      triggerEl &&
      isMouseLikePointerType(pointerType)
    ) {
      const open = () => {
        if (!isNestedTriggerHovered && !disabled && !store.open) {
          store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, triggerEl));
        }
      };

      const openDelay = getOpenDelay();

      if (openDelay === 0) {
        nestedTriggerOpenTimeout.clear();
        open();
      } else {
        nestedTriggerOpenTimeout.start(openDelay, open);
      }
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    const onMouseOver = (event: MouseEvent) => {
      handleNestedTriggerHover(event);
    };
    node.addEventListener('mouseover', onMouseOver);
    return () => {
      node.removeEventListener('mouseover', onMouseOver);
      nestedTriggerOpenTimeout.clear();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<TooltipTriggerState>({
    open: isOpenedByThisTrigger,
  });

  const appliedTriggerProps = $derived(
    isMountedByThisTrigger || store.trackCursorAxis !== 'none'
      ? store.triggerInteractionProps
      : undefined,
  );

  const renderProps = $derived([
    hoverRef(),
    focus().reference,
    appliedTriggerProps,
    {
      id,
      'aria-describedby': isOpenedByThisTrigger ? store.floatingId : undefined,
      [TRIGGER_DISABLED_ATTR]: disabled ? '' : undefined,
      [TOOLTIP_TRIGGER_IDENTIFIER]: disabled ? undefined : '',
      onfocus(event: BaseUIEvent<FocusEvent>) {
        if (isEnabledNestedTriggerTarget(getTargetElement(event))) {
          event.preventBaseUIHandler();
        }
      },
      onmouseleave() {
        isNestedTriggerHovered = false;
        nestedTriggerOpenTimeout.clear();
        pointerType = undefined;
      },
      onpointerenter(event: PointerEvent) {
        pointerType = event.pointerType;
      },
      onpointerdown(event: PointerEvent) {
        pointerType = event.pointerType;
        store.setCloseOnClick(closeOnClick);
        if (closeOnClick && !store.open) {
          store.cancelPendingOpen(event);
        }
      },
      onclick(event: MouseEvent) {
        if (closeOnClick && !store.open) {
          store.cancelPendingOpen(event);
        }
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={triggerStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
