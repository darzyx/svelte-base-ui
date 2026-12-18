<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { PATIENT_CLICK_THRESHOLD } from '../../utils/popups/popupOpenState.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createCompositeItem } from '../../internals/composite/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    closest,
    contains,
    createClick,
    createHoverInteractionSharedState,
    createHoverReferenceInteraction,
    FloatingRootStore,
    FocusGuard,
    getNextTabbable,
    getPreviousTabbable,
    getTabbableNearElement,
    isOutsideEvent,
    safePolygon,
    stopEvent,
    useFloatingTree,
    type HandleCloseContextBase,
  } from '../../floating/index.js';
  import {
    applySafePolygonPointerEventsMutation,
    clearSafePolygonPointerEventsMutation,
  } from '../../floating/interactions/createHover.svelte.js';
  import { mergeProps } from '../../merge-props/index.js';
  import {
    useNavigationMenuDismissContext,
    useNavigationMenuItemContext,
    useNavigationMenuRootContext,
    useNavigationMenuTreeContext,
  } from '../NavigationMenuContext.svelte.js';
  import { isOutsideMenuEvent } from '../utils/isOutsideMenuEvent.js';
  import { NAVIGATION_MENU_TRIGGER_IDENTIFIER } from '../utils/constants.js';
  import type {
    NavigationMenuRootChangeEventDetails,
    NavigationMenuTriggerProps,
    NavigationMenuTriggerState,
  } from '../types.js';

  function getPlacementFromElements(
    domReferenceElement: Element,
    floatingElement: HTMLElement,
  ): HandleCloseContextBase['placement'] {
    const referenceRect = domReferenceElement.getBoundingClientRect();
    const floatingRect = floatingElement.getBoundingClientRect();
    const referenceCenterX = referenceRect.left + referenceRect.width / 2;
    const referenceCenterY = referenceRect.top + referenceRect.height / 2;
    const floatingCenterX = floatingRect.left + floatingRect.width / 2;
    const floatingCenterY = floatingRect.top + floatingRect.height / 2;
    const deltaX = floatingCenterX - referenceCenterX;
    const deltaY = floatingCenterY - referenceCenterY;

    if (Math.abs(deltaX) >= Math.abs(deltaY)) {
      return deltaX >= 0 ? 'right' : 'left';
    }

    return deltaY >= 0 ? 'bottom' : 'top';
  }

  function getHandleCloseContext(
    domReferenceElement: Element,
    floatingElement: HTMLElement,
    nodeId: string | undefined,
  ): HandleCloseContextBase {
    return {
      placement: getPlacementFromElements(domReferenceElement, floatingElement),
      elements: {
        domReference: domReferenceElement,
        floating: floatingElement,
      },
      nodeId,
    };
  }

  let {
    disabled = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuTriggerProps = $props();

  const root = useNavigationMenuRootContext();
  const item = useNavigationMenuItemContext();
  const nodeId = useNavigationMenuTreeContext();
  const tree = useFloatingTree();
  const dismissCtx = useNavigationMenuDismissContext();
  const direction = useDirection();

  const stickIfOpenTimeout = new Timeout();

  let triggerElement = $state.raw<HTMLElement | null>(null);
  let stickIfOpen = $state(true);
  let pointerType = $state<'mouse' | 'touch' | 'pen' | ''>('');

  let switchedOnCurrentClick = false;

  const isActiveItem = $derived(root.open && root.value === item.value);
  const interactionsEnabled = $derived(
    (root.positionerElement != null || root.value == null) && !disabled,
  );
  const hoverFloatingElement = $derived(root.positionerElement || root.viewportElement);
  const hoverInteractionsEnabled = $derived(
    (hoverFloatingElement != null || root.value == null) && !disabled,
  );

  $effect(() => {
    if (!root.open) {
      stickIfOpenTimeout.clear();
      pointerType = '';
    }
  });

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails: Omit<NavigationMenuRootChangeEventDetails, 'preventUnmountOnClose'>,
  ): void {
    const isHover = eventDetails.reason === REASONS.triggerHover;

    if (!interactionsEnabled) {
      return;
    }

    if (pointerType === 'touch' && isHover) {
      return;
    }

    if (!nextOpen && root.value !== item.value) {
      return;
    }

    context.dispatchOpenChange(nextOpen, eventDetails);

    function changeState(): void {
      if (isHover) {
        stickIfOpen = true;
        stickIfOpenTimeout.clear();
        stickIfOpenTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
          stickIfOpen = false;
        });
      }

      if (nextOpen) {
        root.setValue(item.value, eventDetails);
      } else {
        root.setValue(null, eventDetails);
        pointerType = '';
      }
    }

    if (isHover) {
      flushSync(changeState);
    } else {
      changeState();
    }
  }

  const context = new FloatingRootStore({
    open: () => root.open,
    transitionStatus: () => root.transitionStatus,
    nested: root.nested,
    syncOnly: true,
    onOpenChange: handleOpenChange,
  });

  $effect.pre(() => {
    context.setDomReferenceElement(triggerElement);
  });

  $effect.pre(() => {
    context.setFloatingElement(hoverFloatingElement);
  });

  const hoverInteractionState = createHoverInteractionSharedState(context);
  const shouldBlockSafePolygonPointerEvents = $derived(pointerType !== 'touch');

  $effect(() => {
    if (!root.open) {
      context.context.dataRef.current.openEvent = undefined;
      hoverInteractionState.pointerType = undefined;
      hoverInteractionState.interactedInside = false;
      hoverInteractionState.restTimeoutPending = false;
      hoverInteractionState.openChangeTimeout.clear();
      hoverInteractionState.restTimeout.clear();
      clearSafePolygonPointerEventsMutation(hoverInteractionState);
      context.dispatchOpenChange(false, createChangeEventDetails(REASONS.none));
    }
  });

  function getInlineHandleCloseContext(): HandleCloseContextBase | null {
    if (!root.nested || root.positionerElement || !triggerElement || !hoverFloatingElement) {
      return null;
    }

    return getHandleCloseContext(triggerElement, hoverFloatingElement, nodeId);
  }

  function getScope(): HTMLElement | null {
    if (root.nested && root.positionerElement) {
      return null;
    }

    return closest(triggerElement, 'ul') as HTMLElement | null;
  }

  const hoverProps = createHoverReferenceInteraction(context, {
    enabled: () => hoverInteractionsEnabled,
    move: () => false,
    handleClose: () =>
      safePolygon({
        blockPointerEvents: shouldBlockSafePolygonPointerEvents,
        getScope,
      }),
    restMs: () => (root.mounted && root.positionerElement ? 0 : root.delay),
    delay: () => ({ close: root.closeDelay }),
    getTriggerElement: () => triggerElement,
    getHandleCloseContext: getInlineHandleCloseContext,
  });

  const click = createClick(context, {
    enabled: () => interactionsEnabled,
    stickIfOpen: () => stickIfOpen,
    toggle: () => isActiveItem && !switchedOnCurrentClick,
  });

  const referenceProps = $derived(mergeProps(click().reference ?? {}, hoverProps() ?? {}));

  $effect.pre(() => {
    if (isActiveItem) {
      root.setFloatingRootContext(context);
      root.prevTriggerElementRef.current = triggerElement;
    }
  });

  function handleOpenEvent(event: MouseEvent | KeyboardEvent): void {
    if (disabled) {
      return;
    }

    flushSync(() => {
      const currentTarget = event.currentTarget as HTMLElement;
      const prevTriggerRect = root.prevTriggerElementRef.current?.getBoundingClientRect();

      if (root.mounted && prevTriggerRect && triggerElement) {
        const nextTriggerRect = triggerElement.getBoundingClientRect();
        const isMovingRight = nextTriggerRect.left > prevTriggerRect.left;
        const isMovingDown = nextTriggerRect.top > prevTriggerRect.top;

        if (root.orientation === 'horizontal' && nextTriggerRect.left !== prevTriggerRect.left) {
          root.setActivationDirection(isMovingRight ? 'right' : 'left');
        } else if (root.orientation === 'vertical' && nextTriggerRect.top !== prevTriggerRect.top) {
          root.setActivationDirection(isMovingDown ? 'down' : 'up');
        }
      }

      if (event.type !== 'click' && root.value != null) {
        context.context.dataRef.current.openEvent = undefined;
      }

      if (pointerType === 'touch' && event.type !== 'click') {
        return;
      }

      const prevValue = root.value;
      if (prevValue != null && event.type !== 'keydown') {
        if (prevValue !== item.value) {
          if (event.type === 'click') {
            switchedOnCurrentClick = true;
            queueMicrotask(() => {
              switchedOnCurrentClick = false;
            });
          } else if (event.type === 'mouseenter') {
            context.context.dataRef.current.openEvent = event;
            stickIfOpen = true;
            stickIfOpenTimeout.clear();
            stickIfOpenTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
              stickIfOpen = false;
            });
          }
        }
        root.setValue(
          item.value,
          createChangeEventDetails(
            event.type === 'mouseenter' ? REASONS.triggerHover : REASONS.triggerPress,
            event,
          ),
        );
      }

      if (
        event.type === 'mouseenter' &&
        shouldBlockSafePolygonPointerEvents &&
        (!root.nested || !root.positionerElement) &&
        hoverFloatingElement
      ) {
        const floatingEl = hoverFloatingElement;
        const applyPointerEventsMutation = () => {
          const scopeElement = getScope() ?? currentTarget.ownerDocument.body;

          applySafePolygonPointerEventsMutation(hoverInteractionState, {
            scopeElement,
            referenceElement: currentTarget,
            floatingElement: floatingEl,
          });
        };

        if (root.value != null && root.value !== item.value) {
          queueMicrotask(applyPointerEventsMutation);
        } else {
          applyPointerEventsMutation();
        }
      }
    });
  }

  function handleSetPointerType(event: PointerEvent): void {
    pointerType = event.pointerType as 'mouse' | 'touch' | 'pen' | '';
  }

  function handleTriggerPointerDown(event: PointerEvent): void {
    handleSetPointerType(event);
    clearSafePolygonPointerEventsMutation(hoverInteractionState);
  }

  const button = createButton({
    disabled: () => disabled,
    focusableWhenDisabled: () => true,
    native: () => nativeButton,
  });

  const compositeItem = createCompositeItem({ optional: true });

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerElement = node;
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      stickIfOpenTimeout.clear();
      clearSafePolygonPointerEventsMutation(hoverInteractionState);
      cleanupButton?.();
      untrack(() => {
        if (triggerElement === node) {
          triggerElement = null;
        }
      });
    };
  };

  const componentState = $derived<NavigationMenuTriggerState>({
    open: isActiveItem,
    disabled,
  });

  const defaultProps = $derived({
    tabindex: 0,
    onmouseenter: handleOpenEvent,
    onclick: handleOpenEvent,
    onpointerenter: handleSetPointerType,
    onpointerdown: handleTriggerPointerDown,
    'aria-expanded': isActiveItem ? 'true' : 'false',
    'aria-controls': isActiveItem ? root.popupElement?.id : undefined,
    [NAVIGATION_MENU_TRIGGER_IDENTIFIER]: '',
    onfocus() {
      if (!isActiveItem) {
        return;
      }
      root.setViewportInert(false);
    },
    onmouseleave() {
      if (root.value == null) {
        clearSafePolygonPointerEventsMutation(hoverInteractionState);
      }
    },
    onkeydown(event: KeyboardEvent) {
      if (root.nested) {
        return;
      }

      const verticalOpenKey = direction.current === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const openHorizontal = root.orientation === 'horizontal' && event.key === 'ArrowDown';
      const openVertical = root.orientation === 'vertical' && event.key === verticalOpenKey;

      if (openHorizontal || openVertical) {
        if (disabled) {
          return;
        }
        root.setValue(item.value, createChangeEventDetails(REASONS.listNavigation, event));
        handleOpenEvent(event);
        stopEvent(event);
      }
    },
    onblur(event: FocusEvent) {
      if (
        root.positionerElement &&
        root.popupElement &&
        isOutsideMenuEvent(
          {
            currentTarget: event.currentTarget as HTMLElement | null,
            relatedTarget: event.relatedTarget as HTMLElement | null,
          },
          { popupElement: root.popupElement, rootRef: root.rootRef, tree, nodeId },
        )
      ) {
        root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
      }
    },
    onfocusout(event: FocusEvent) {
      if (
        root.open &&
        root.positionerElement &&
        root.popupElement &&
        event.relatedTarget &&
        isOutsideMenuEvent(
          {
            currentTarget: event.currentTarget as HTMLElement | null,
            relatedTarget: event.relatedTarget as HTMLElement | null,
          },
          { popupElement: root.popupElement, rootRef: root.rootRef, tree, nodeId },
        )
      ) {
        root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
      }
    },
  });

  const renderProps = $derived([
    compositeItem.getProps(),
    referenceProps,
    dismissCtx?.dismissProps?.reference ?? {},
    defaultProps,
    restProps,
    button.getButtonProps,
  ]);

  const ownerStyle = serializeStyle(visuallyHidden);
  const referenceElement = $derived(hoverFloatingElement);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
{#if isActiveItem}
  <FocusGuard
    bind:ref={
      () => root.beforeOutsideRef.current,
      (v) => {
        root.beforeOutsideRef.current = v ?? null;
      }
    }
    onfocus={(event: FocusEvent) => {
      if (referenceElement && isOutsideEvent(event, referenceElement)) {
        root.beforeInsideRef.current?.focus();
      } else {
        const prevTabbable = getPreviousTabbable(triggerElement);
        prevTabbable?.focus();
      }
    }}
  />
  <span aria-owns={root.viewportElement?.id} style={ownerStyle}></span>
  <FocusGuard
    bind:ref={
      () => root.afterOutsideRef.current,
      (v) => {
        root.afterOutsideRef.current = v ?? null;
      }
    }
    onfocus={(event: FocusEvent) => {
      if (referenceElement && isOutsideEvent(event, referenceElement)) {
        flushSync(() => {
          root.setViewportInert(false);
        });
        const elementToFocus = root.afterInsideRef.current || triggerElement;
        elementToFocus?.focus();
      } else {
        let nextTabbable = getNextTabbable(triggerElement);

        if (
          root.nested &&
          !root.positionerElement &&
          referenceElement &&
          nextTabbable &&
          contains(referenceElement, nextTabbable)
        ) {
          nextTabbable = getTabbableNearElement(root.afterInsideRef.current, 1);
        }

        nextTabbable?.focus();

        if (
          (!root.nested || root.positionerElement) &&
          !contains(root.rootRef.current, nextTabbable)
        ) {
          root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
        }
      }
    }}
  />
{/if}
