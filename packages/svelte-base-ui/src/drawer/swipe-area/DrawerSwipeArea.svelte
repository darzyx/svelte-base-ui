<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { NOOP } from '../../internals/noop.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { isVirtualClick } from '../../floating/utils/event.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import {
    useDrawerProviderContext,
    useDrawerRootContext,
  } from '../DrawerContext.svelte.js';
  import {
    createSwipeDismiss,
    getDisplacement,
  } from '../utils/createSwipeDismiss.svelte.js';
  import { getElementTransform } from '../utils/getElementTransform.js';
  import {
    DRAWER_HEIGHT_VAR,
    DRAWER_SWIPE_MOVEMENT_X_VAR,
    DRAWER_SWIPE_MOVEMENT_Y_VAR,
    DRAWER_SWIPE_PROGRESS_VAR,
  } from '../utils/constants.js';
  import type {
    DrawerSwipeAreaProps,
    DrawerSwipeAreaState,
    DrawerSwipeDirection,
  } from '../types.js';

  const DEFAULT_SWIPE_OPEN_RATIO = 0.5;
  const MIN_SWIPE_START_DISTANCE = 1;
  const VELOCITY_THRESHOLD = 0.1;
  const FALLBACK_SWIPE_OPEN_THRESHOLD = 40;

  const stateAttributesMapping: StateAttributesMapping<DrawerSwipeAreaState> = {
    open(value) {
      return value ? { 'data-open': '' } : { 'data-closed': '' };
    },
    swiping(value) {
      return value ? { 'data-swiping': '' } : null;
    },
    swipeDirection(value) {
      return { 'data-swipe-direction': value };
    },
    disabled(value) {
      return value ? { 'data-disabled': '' } : null;
    },
  };

  const oppositeSwipeDirection: Record<DrawerSwipeDirection, DrawerSwipeDirection> = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
  };

  function resolveTouchAction(direction: DrawerSwipeDirection): string {
    return direction === 'left' || direction === 'right' ? 'pan-y' : 'pan-x';
  }

  let {
    disabled = false,
    swipeDirection: swipeDirectionProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerSwipeAreaProps = $props();

  const store = useDialogRootContext();
  const drawer = useDrawerRootContext();
  const providerContext = useDrawerProviderContext();

  const generatedId = $props.id();
  const swipeAreaId = $derived(
    typeof restProps.id === 'string' && restProps.id.length > 0 ? restProps.id : generatedId,
  );

  let swipeActive = $state(false);
  let swipeAreaElement = $state.raw<HTMLDivElement | null>(null);
  let swipeStartEvent: PointerEvent | TouchEvent | null = null;
  let openedBySwipe = false;
  const dragDelta = { x: 0, y: 0 };
  let closedOffset: number | null = null;
  let appliedSwipeStyles = false;
  let swipePopupElement: HTMLElement | null = null;
  let swipeBackdropElement: HTMLElement | null = null;
  let popupTransition: string | null = null;
  let releaseGuardCleanup: () => void = NOOP;

  let unregisterTrigger: () => void = NOOP;

  const swipeAreaAttachment: Attachment<HTMLElement> = (node) => {
    const divNode = node as HTMLDivElement;
    untrack(() => {
      swipeAreaElement = divNode;
      unregisterTrigger();
      unregisterTrigger = store.registerTrigger(swipeAreaId, divNode, undefined);
    });
    return () => {
      untrack(() => {
        if (swipeAreaElement === divNode) {
          swipeAreaElement = null;
        }
        unregisterTrigger();
        unregisterTrigger = NOOP;
      });
    };
  };

  $effect.pre(() => {
    const id = swipeAreaId;
    const el = swipeAreaElement;
    if (!el) {
      return undefined;
    }
    const cleanup = store.registerTrigger(id, el, undefined);
    return () => {
      cleanup();
    };
  });

  const resolvedSwipeDirection = $derived<DrawerSwipeDirection>(
    swipeDirectionProp ?? oppositeSwipeDirection[drawer.swipeDirection],
  );
  const dismissDirection = $derived<DrawerSwipeDirection>(
    oppositeSwipeDirection[resolvedSwipeDirection],
  );
  const enabled = $derived(!disabled && (!store.open || swipeActive));

  function resetDragDelta(): void {
    dragDelta.x = 0;
    dragDelta.y = 0;
  }

  function disableDismissForSwipe(): void {
    releaseGuardCleanup();
    store.outsidePressEnabled = false;
  }

  function enableDismissAfterRelease(): void {
    releaseGuardCleanup();

    const doc = ownerDocument(swipeAreaElement);

    function restore(event?: MouseEvent) {
      if (event?.type === 'click' && event.detail !== 0 && !isVirtualClick(event)) {
        return;
      }

      releaseGuardCleanup = NOOP;
      doc.removeEventListener('pointerdown', restore, true);
      doc.removeEventListener('click', restore, true);
      store.outsidePressEnabled = true;
    }

    releaseGuardCleanup = restore;
    doc.addEventListener('pointerdown', restore, true);
    doc.addEventListener('click', restore, true);
  }

  function getPopupSize(popupElement: HTMLElement): number | null {
    const isHorizontal = dismissDirection === 'left' || dismissDirection === 'right';
    const size = isHorizontal ? popupElement.offsetWidth : popupElement.offsetHeight;
    if (size <= 0) {
      return null;
    }
    return size;
  }

  function resolvePopupSize(): number | null {
    const popupElement = store.popupElement;
    return popupElement ? getPopupSize(popupElement) : null;
  }

  function resolveClosedOffset(popupElement: HTMLElement): number | null {
    const offset = getPopupSize(popupElement);
    if (offset == null) {
      return null;
    }

    const isHorizontal = dismissDirection === 'left' || dismissDirection === 'right';
    const transform = getElementTransform(popupElement);
    const transformOffset = isHorizontal ? transform.x : transform.y;
    if (Number.isFinite(transformOffset) && Math.abs(transformOffset) > 0.5) {
      return Math.min(offset, Math.abs(transformOffset));
    }

    return offset;
  }

  function resolveSwipeOpenThreshold(): number {
    const popupSize = resolvePopupSize();
    if (popupSize == null) {
      return FALLBACK_SWIPE_OPEN_THRESHOLD;
    }

    return popupSize * DEFAULT_SWIPE_OPEN_RATIO;
  }

  function applySwipeMovement(): void {
    const popupElement = store.popupElement;
    if (!popupElement) {
      return;
    }

    if (!store.open || !store.mounted) {
      return;
    }

    if (closedOffset == null) {
      closedOffset = resolveClosedOffset(popupElement);
    }

    if (closedOffset === null) {
      return;
    }

    const { x, y } = dragDelta;
    const displacement = getDisplacement(resolvedSwipeDirection, x, y);
    const clampedDisplacement = Math.max(0, displacement);
    const dampedDisplacement =
      clampedDisplacement > closedOffset
        ? closedOffset + Math.sqrt(clampedDisplacement - closedOffset)
        : clampedDisplacement;
    const remaining = closedOffset - dampedDisplacement;
    const directionSign = dismissDirection === 'left' || dismissDirection === 'up' ? -1 : 1;
    const movement = remaining * directionSign;
    const isHorizontal = dismissDirection === 'left' || dismissDirection === 'right';
    const movementX = isHorizontal ? movement : 0;
    const movementY = isHorizontal ? 0 : movement;
    const openProgress = Math.max(0, Math.min(1, clampedDisplacement / closedOffset));
    const backdropProgress = Math.max(0, Math.min(1, 1 - openProgress));
    const frontmostHeight = drawer.frontmostHeight;

    popupElement.style.setProperty(DRAWER_SWIPE_MOVEMENT_X_VAR, `${movementX}px`);
    popupElement.style.setProperty(DRAWER_SWIPE_MOVEMENT_Y_VAR, `${movementY}px`);
    popupElement.setAttribute('data-swiping', '');
    swipePopupElement = popupElement;
    if (popupTransition === null) {
      popupTransition = popupElement.style.transition;
    }
    popupElement.style.transition = 'none';

    const backdropElement = store.backdropElement;
    if (backdropElement) {
      backdropElement.setAttribute('data-swiping', '');
      swipeBackdropElement = backdropElement;
      backdropElement.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, `${backdropProgress}`);
      if (openProgress > 0 && frontmostHeight > 0) {
        backdropElement.style.setProperty(DRAWER_HEIGHT_VAR, `${frontmostHeight}px`);
      } else {
        backdropElement.style.removeProperty(DRAWER_HEIGHT_VAR);
      }
    }

    providerContext?.visualStateStore.set({
      swipeProgress: openProgress,
      frontmostHeight: openProgress > 0 ? frontmostHeight : 0,
    });
    appliedSwipeStyles = true;
    drawer.swipeAreaActiveRef.current = true;
  }

  function clearSwipeStyles(): void {
    const popupElement = swipePopupElement;
    if (popupElement) {
      popupElement.style.removeProperty(DRAWER_SWIPE_MOVEMENT_X_VAR);
      popupElement.style.removeProperty(DRAWER_SWIPE_MOVEMENT_Y_VAR);
      popupElement.removeAttribute('data-swiping');
    }

    if (popupElement && popupTransition !== null) {
      popupElement.style.transition = popupTransition;
      popupTransition = null;
    }

    const backdropElement = swipeBackdropElement;
    if (backdropElement) {
      backdropElement.removeAttribute('data-swiping');
      backdropElement.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, '0');
      backdropElement.style.removeProperty(DRAWER_HEIGHT_VAR);
    }

    providerContext?.visualStateStore.set({ swipeProgress: 0, frontmostHeight: 0 });
    appliedSwipeStyles = false;
    swipePopupElement = null;
    swipeBackdropElement = null;
    drawer.swipeAreaActiveRef.current = false;
  }

  function openDrawer(event?: PointerEvent | TouchEvent): void {
    openedBySwipe = true;
    store.setOpen(
      true,
      createChangeEventDetails(REASONS.swipe, event, swipeAreaElement ?? undefined) as any,
    );
  }

  function closeDrawer(event?: PointerEvent | TouchEvent): void {
    store.setOpen(
      false,
      createChangeEventDetails(REASONS.swipe, event, swipeAreaElement ?? undefined) as any,
    );
  }

  function resetSwipeInteractionState(): void {
    swipeStartEvent = null;
    openedBySwipe = false;
    closedOffset = null;
    swipeActive = false;
  }

  function finishSwipeInteraction(): void {
    resetSwipeInteractionState();
    enableDismissAfterRelease();
    resetDragDelta();
    clearSwipeStyles();
  }

  const swipe = createSwipeDismiss({
    enabled: () => enabled,
    directions: () => [resolvedSwipeDirection],
    getElement: () => swipeAreaElement,
    trackDrag: false,
    movementCssVars: {
      x: DRAWER_SWIPE_MOVEMENT_X_VAR,
      y: DRAWER_SWIPE_MOVEMENT_Y_VAR,
    },
    onSwipeStart(event) {
      disableDismissForSwipe();
      swipeStartEvent = event;
      openedBySwipe = false;
      swipeActive = true;
      resetDragDelta();
    },
    onProgress(_progress, details) {
      if (!details || !swipeStartEvent) {
        return;
      }

      dragDelta.x = details.deltaX;
      dragDelta.y = details.deltaY;

      if (details.direction !== resolvedSwipeDirection) {
        return;
      }

      const displacement = getDisplacement(resolvedSwipeDirection, details.deltaX, details.deltaY);
      if (!openedBySwipe && displacement < MIN_SWIPE_START_DISTANCE) {
        return;
      }

      if (!openedBySwipe && !store.open) {
        openDrawer(swipeStartEvent);
      }

      applySwipeMovement();
    },
    onRelease({ event, direction, deltaX, deltaY, releaseVelocityX, releaseVelocityY }) {
      const displacement = getDisplacement(resolvedSwipeDirection, deltaX, deltaY);
      const releaseVelocity = getDisplacement(
        resolvedSwipeDirection,
        releaseVelocityX,
        releaseVelocityY,
      );
      const threshold = resolveSwipeOpenThreshold();
      const hasEnoughDistance = displacement >= threshold;
      const hasEnoughVelocity = releaseVelocity >= VELOCITY_THRESHOLD;
      const shouldOpen =
        direction === resolvedSwipeDirection &&
        (hasEnoughDistance || hasEnoughVelocity) &&
        !disabled;

      if (shouldOpen) {
        if (!store.open) {
          openDrawer(event);
        }
      } else if (openedBySwipe && store.open) {
        closeDrawer(event);
      }

      finishSwipeInteraction();

      return false;
    },
    onCancel: finishSwipeInteraction,
  });

  // Re-assert swipe styles whenever the popup/backdrop mounts or updates during an active swipe-open.
  $effect(() => {
    const _open = store.open;
    const _mounted = store.mounted;
    const _popup = store.popupElement;
    const _backdrop = store.backdropElement;
    const _height = drawer.frontmostHeight;
    void _open;
    void _mounted;
    void _popup;
    void _backdrop;
    void _height;
    if (swipeActive && (appliedSwipeStyles || openedBySwipe)) {
      untrack(() => {
        applySwipeMovement();
      });
    }
  });

  $effect.pre(() => {
    if (!enabled) {
      untrack(() => {
        if (swipeActive) {
          enableDismissAfterRelease();
        }
        swipe.reset();
        resetDragDelta();
        clearSwipeStyles();
        resetSwipeInteractionState();
      });
    }
  });

  $effect(() => {
    return () => {
      releaseGuardCleanup();
      store.outsidePressEnabled = true;
    };
  });

  const swipePointerProps = $derived(swipe.getPointerProps());
  const swipeTouchProps = $derived(swipe.getTouchProps());

  const componentState = $derived<DrawerSwipeAreaState>({
    open: store.open,
    swiping: swipe.swiping,
    swipeDirection: resolvedSwipeDirection,
    disabled,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      'aria-hidden': true,
      style: {
        pointerEvents: !enabled ? 'none' : undefined,
        touchAction: resolveTouchAction(resolvedSwipeDirection),
      },
      onpointerdown(event: PointerEvent) {
        if (event.pointerType === 'touch') {
          return;
        }
        swipePointerProps.onpointerdown?.(event);

        if (event.cancelable) {
          event.preventDefault();
        }
      },
      onpointermove(event: PointerEvent) {
        if (event.pointerType === 'touch') {
          return;
        }
        swipePointerProps.onpointermove?.(event);
      },
      onpointerup(event: PointerEvent) {
        if (event.pointerType === 'touch') {
          return;
        }
        swipePointerProps.onpointerup?.(event);
      },
      onpointercancel(event: PointerEvent) {
        if (event.pointerType === 'touch') {
          return;
        }
        swipePointerProps.onpointercancel?.(event);
      },
    },
    swipeTouchProps,
    swipeAreaId ? { id: swipeAreaId } : undefined,
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={swipeAreaAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
