<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { getCssDimensions } from '../../utils/getCssDimensions.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { PATIENT_CLICK_THRESHOLD } from '../../utils/popups/popupOpenState.js';
  import { TransitionStatusDataAttributes } from '../../internals/stateAttributesMapping.js';
  import { createAnimationsFinished } from '../../internals/createAnimationsFinished.svelte.js';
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
  import {
    POPUP_HEIGHT,
    POPUP_WIDTH,
    POSITIONER_HEIGHT,
    POSITIONER_WIDTH,
    setSharedFixedSize,
  } from '../utils/setSharedFixedSize.js';
  import type {
    NavigationMenuRootChangeEventDetails,
    NavigationMenuTriggerProps,
    NavigationMenuTriggerState,
  } from '../types.js';

  const DEFAULT_SIZE = { width: 0, height: 0 };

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
  const mutationFrame = AnimationFrame.create();
  const resizeFrame = AnimationFrame.create();
  const sizeFrame = AnimationFrame.create();

  let triggerElement = $state.raw<HTMLElement | null>(null);
  let stickIfOpen = $state(true);
  let pointerType = $state<'mouse' | 'touch' | 'pen' | ''>('');

  let prevSize = DEFAULT_SIZE;
  let skipAutoSizeSync = false;
  let switchedOnCurrentClick = false;

  const isActiveItem = $derived(root.open && root.value === item.value);
  const interactionsEnabled = $derived(
    (root.positionerElement != null || root.value == null) && !disabled,
  );
  const hoverFloatingElement = $derived(root.positionerElement || root.viewportElement);
  const hoverInteractionsEnabled = $derived(
    (hoverFloatingElement != null || root.value == null) && !disabled,
  );

  const runOnceAnimationsFinish = createAnimationsFinished(() => root.popupElement);

  function cancelAutoSizeReset(force = false): void {
    if (!force && root.popupAutoSizeResetRef.current.owner !== item.value) {
      return;
    }

    root.popupAutoSizeResetRef.current.abortController?.abort();
    root.popupAutoSizeResetRef.current.abortController = null;
    root.popupAutoSizeResetRef.current.owner = null;
  }

  $effect.pre(() => {
    if (isActiveItem) {
      return;
    }

    mutationFrame.cancel();
    sizeFrame.cancel();
    cancelAutoSizeReset();
  });

  function setAutoSizes(element: HTMLElement): void {
    element.style.setProperty(POPUP_WIDTH, 'auto');
    element.style.setProperty(POPUP_HEIGHT, 'auto');
  }

  function clearFixedSizes(popup: HTMLElement, positioner: HTMLElement): void {
    popup.style.removeProperty(POPUP_WIDTH);
    popup.style.removeProperty(POPUP_HEIGHT);
    positioner.style.removeProperty(POSITIONER_WIDTH);
    positioner.style.removeProperty(POSITIONER_HEIGHT);
  }

  function scheduleAutoSizeReset(popup: HTMLElement): void {
    cancelAutoSizeReset(true);

    const abortController = new AbortController();
    root.popupAutoSizeResetRef.current.abortController = abortController;
    root.popupAutoSizeResetRef.current.owner = item.value;

    runOnceAnimationsFinish(() => {
      root.popupAutoSizeResetRef.current.abortController = null;
      root.popupAutoSizeResetRef.current.owner = null;
      setAutoSizes(popup);
    }, abortController.signal);
  }

  function handleValueChange(
    popup: HTMLElement,
    positioner: HTMLElement,
    currentWidth: number,
    currentHeight: number,
  ): void {
    cancelAutoSizeReset(true);

    clearFixedSizes(popup, positioner);

    const { width, height } = getCssDimensions(popup);
    const measuredWidth = width || prevSize.width;
    const measuredHeight = height || prevSize.height;

    if (currentHeight === 0 || currentWidth === 0) {
      currentWidth = measuredWidth;
      currentHeight = measuredHeight;
    }

    popup.style.setProperty(POPUP_WIDTH, `${currentWidth}px`);
    popup.style.setProperty(POPUP_HEIGHT, `${currentHeight}px`);
    positioner.style.setProperty(POSITIONER_WIDTH, `${measuredWidth}px`);
    positioner.style.setProperty(POSITIONER_HEIGHT, `${measuredHeight}px`);

    sizeFrame.request(() => {
      if (!isActiveItem) {
        return;
      }

      popup.style.setProperty(POPUP_WIDTH, `${measuredWidth}px`);
      popup.style.setProperty(POPUP_HEIGHT, `${measuredHeight}px`);

      scheduleAutoSizeReset(popup);
    });
  }

  function handleInterruptedMutationResize(
    popup: HTMLElement,
    positioner: HTMLElement,
    currentWidth: number,
    currentHeight: number,
  ): void {
    sizeFrame.cancel();
    mutationFrame.cancel();
    cancelAutoSizeReset(true);

    if (currentWidth === 0 || currentHeight === 0) {
      return;
    }

    setSharedFixedSize(popup, positioner, currentWidth, currentHeight);

    mutationFrame.request(() => {
      mutationFrame.request(() => {
        clearFixedSizes(popup, positioner);

        const { width, height } = getCssDimensions(popup);
        const measuredWidth = width || currentWidth;
        const measuredHeight = height || currentHeight;

        setSharedFixedSize(popup, positioner, currentWidth, currentHeight);

        sizeFrame.request(() => {
          if (!isActiveItem) {
            return;
          }

          setSharedFixedSize(popup, positioner, measuredWidth, measuredHeight);
          scheduleAutoSizeReset(popup);
        });
      });
    });
  }

  function syncCurrentSize(popup: HTMLElement, positioner: HTMLElement): void {
    sizeFrame.cancel();
    cancelAutoSizeReset(true);

    clearFixedSizes(popup, positioner);

    const { width, height } = getCssDimensions(popup);

    if (width === 0 || height === 0) {
      return;
    }

    prevSize = { width, height };
    setAutoSizes(popup);
    positioner.style.setProperty(POSITIONER_WIDTH, `${width}px`);
    positioner.style.setProperty(POSITIONER_HEIGHT, `${height}px`);
  }

  function getMutationBaseline(popup: HTMLElement) {
    const popupWidth = popup.style.getPropertyValue(POPUP_WIDTH);
    const popupHeight = popup.style.getPropertyValue(POPUP_HEIGHT);
    const isResizing =
      popupWidth !== '' && popupWidth !== 'auto' && popupHeight !== '' && popupHeight !== 'auto';

    if (!isResizing) {
      return { size: prevSize, syncPositioner: false };
    }

    return {
      size: {
        width: popup.offsetWidth || prevSize.width,
        height: popup.offsetHeight || prevSize.height,
      },
      syncPositioner: true,
    };
  }

  $effect(() => {
    if (!root.open) {
      stickIfOpenTimeout.clear();
      mutationFrame.cancel();
      resizeFrame.cancel();
      sizeFrame.cancel();
      cancelAutoSizeReset(true);
      skipAutoSizeSync = false;
      pointerType = '';
    }
  });

  $effect(() => {
    if (!root.mounted) {
      prevSize = DEFAULT_SIZE;
    }
  });

  $effect.pre(() => {
    const popup = root.popupElement;
    if (!popup || typeof ResizeObserver !== 'function') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => {
      prevSize = {
        width: popup.offsetWidth,
        height: popup.offsetHeight,
      };
    });

    resizeObserver.observe(popup);

    return () => {
      resizeObserver.disconnect();
    };
  });

  $effect(() => {
    const popup = root.popupElement;
    const positioner = root.positionerElement;
    if (!root.open || !isActiveItem || !popup || !positioner) {
      return undefined;
    }

    const win = ownerWindow(positioner);
    function handleResize(): void {
      resizeFrame.cancel();
      resizeFrame.request(() => syncCurrentSize(popup!, positioner!));
    }

    const unsubscribe = addEventListener(win, 'resize', handleResize);

    return () => {
      resizeFrame.cancel();
      unsubscribe();
    };
  });

  $effect(() => {
    const observedElement = root.currentContentRef.current;
    const popup = root.popupElement;
    const positioner = root.positionerElement;
    const transitionStatus = root.transitionStatus;

    if (
      !observedElement ||
      !popup ||
      !positioner ||
      !isActiveItem ||
      typeof MutationObserver !== 'function'
    ) {
      return undefined;
    }

    const mutationObserver = new MutationObserver(() => {
      if (
        transitionStatus === 'starting' ||
        popup.hasAttribute(TransitionStatusDataAttributes.startingStyle)
      ) {
        syncCurrentSize(popup, positioner);
        return;
      }

      const { size, syncPositioner } = getMutationBaseline(popup);

      if (syncPositioner) {
        handleInterruptedMutationResize(popup, positioner, size.width, size.height);
        return;
      }

      handleValueChange(popup, positioner, size.width, size.height);
    });

    mutationObserver.observe(observedElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });

    return () => {
      mutationObserver.disconnect();
    };
  });

  const hasContent = $derived(Boolean(root.currentContentRef.current));

  $effect(() => {
    const popup = root.popupElement;
    const positioner = root.positionerElement;
    const isOpen = root.open;
    const contentMounted = hasContent;
    void root.transitionStatus;

    if (untrack(() => isActiveItem) && isOpen && popup && positioner && contentMounted) {
      if (skipAutoSizeSync) {
        skipAutoSizeSync = false;
        return;
      }

      const { width, height } = getCssDimensions(popup);
      handleValueChange(popup, positioner, width, height);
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

  function handleActivation(event: MouseEvent | KeyboardEvent): void {
    flushSync(() => {
      const currentTarget = event.currentTarget as HTMLElement;
      const prevTriggerRect = root.prevTriggerElementRef.current?.getBoundingClientRect();

      if (root.mounted && prevTriggerRect && triggerElement) {
        const nextTriggerRect = triggerElement.getBoundingClientRect();
        const isMovingRight = nextTriggerRect.left > prevTriggerRect.left;
        const isMovingDown = nextTriggerRect.top > prevTriggerRect.top;

        if (root.orientation === 'horizontal' && nextTriggerRect.left !== prevTriggerRect.left) {
          root.setActivationDirection(isMovingRight ? 'right' : 'left');
        } else if (
          root.orientation === 'vertical' &&
          nextTriggerRect.top !== prevTriggerRect.top
        ) {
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

  function handleOpenEvent(event: MouseEvent | KeyboardEvent): void {
    if (disabled) {
      return;
    }

    const popup = root.popupElement;
    const positioner = root.positionerElement;

    if (!popup || !positioner) {
      handleActivation(event);
      return;
    }

    const { width, height } = getCssDimensions(popup);
    const shouldSkipAutoSizeSync =
      root.value != null &&
      root.value !== item.value &&
      (event.type === 'click' || pointerType !== 'touch');

    handleActivation(event);

    if (shouldSkipAutoSizeSync) {
      skipAutoSizeSync = true;
    }

    handleValueChange(popup, positioner, width, height);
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
      mutationFrame.cancel();
      resizeFrame.cancel();
      sizeFrame.cancel();
      cancelAutoSizeReset();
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
