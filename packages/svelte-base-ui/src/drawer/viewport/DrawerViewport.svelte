<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import { isElement } from '@floating-ui/utils/dom';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { createAnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { clamp } from '../../utils/clamp.js';
  import { mergeProps } from '../../merge-props/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { activeElement, closest, contains, getTarget } from '../../floating/index.js';
  import { isEventTargetWithin } from '../../floating/utils/element.js';
  import { useDialogRootContext } from '../../dialog/root/DialogRootContext.svelte.js';
  import DialogViewport from '../../dialog/viewport/DialogViewport.svelte';
  import {
    setDrawerViewportContext,
    useDrawerProviderContext,
    useDrawerRootContext,
    useDrawerVirtualKeyboardContext,
  } from '../DrawerContext.svelte.js';
  import {
    closestSnapPointIndex,
    createDrawerSnapPoints,
    getSnapPointSwipeMovement,
    type ResolvedDrawerSnapPoint,
  } from '../root/createDrawerSnapPoints.svelte.js';
  import {
    AXIS_SWIPE_IGNORE_SELECTORS,
    createSwipeDismiss,
    getDisplacement,
    type SwipeDirection,
    type SwipeDismissProgressDetails,
  } from '../utils/createSwipeDismiss.svelte.js';
  import type { ScrollAxis } from '../utils/scrollable.js';
  import { getElementAtPoint } from '../utils/getElementAtPoint.js';
  import {
    BASE_UI_SWIPE_IGNORE_SELECTOR,
    DRAWER_CONTENT_ATTRIBUTE,
    DRAWER_HEIGHT_VAR,
    DRAWER_SWIPE_MOVEMENT_X_VAR,
    DRAWER_SWIPE_MOVEMENT_Y_VAR,
    DRAWER_SWIPE_PROGRESS_VAR,
    DRAWER_SWIPE_STRENGTH_VAR,
  } from '../utils/constants.js';
  import type { DrawerSnapPoint, DrawerViewportProps } from '../types.js';

  const MIN_SWIPE_THRESHOLD = 10;
  const FAST_SWIPE_VELOCITY = 0.5;
  const SNAP_VELOCITY_THRESHOLD = 0.5;
  const SNAP_VELOCITY_MULTIPLIER = 300;
  const MAX_SNAP_VELOCITY = 4;
  const MIN_SWIPE_RELEASE_VELOCITY = 0.2;
  const MAX_SWIPE_RELEASE_VELOCITY = 4;
  const MIN_SWIPE_RELEASE_DURATION_MS = 80;
  const MAX_SWIPE_RELEASE_DURATION_MS = 360;
  const MIN_SWIPE_RELEASE_SCALAR = 0.1;
  const MAX_SWIPE_RELEASE_SCALAR = 1;
  // Pointer drags are ignored on any `data-base-ui-swipe-ignore` element and on `Drawer.Content`.
  const POINTER_SWIPE_IGNORE_SELECTOR = `${BASE_UI_SWIPE_IGNORE_SELECTOR},[${DRAWER_CONTENT_ATTRIBUTE}]`;

  function setBackdropSwipingAttribute(
    backdropElement: HTMLElement | null,
    swiping: boolean,
  ): void {
    backdropElement?.toggleAttribute('data-swiping', swiping);
  }

  function getBaseSwipeSize(element: HTMLElement, direction: SwipeDirection): number {
    return direction === 'left' || direction === 'right'
      ? element.offsetWidth
      : element.offsetHeight;
  }

  function getBaseSwipeThreshold(element: HTMLElement, direction: SwipeDirection): number {
    return Math.max(getBaseSwipeSize(element, direction) * 0.5, MIN_SWIPE_THRESHOLD);
  }

  function isTextSelectionControl(
    target: Element,
  ): target is HTMLInputElement | HTMLTextAreaElement {
    return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
  }

  function hasSelectionEndpointWithin(selection: Selection, target: Element | null): boolean {
    const anchorElement = isElement(selection.anchorNode)
      ? selection.anchorNode
      : selection.anchorNode?.parentElement;
    const focusElement = isElement(selection.focusNode)
      ? selection.focusNode
      : selection.focusNode?.parentElement;

    return contains(target, anchorElement) || contains(target, focusElement);
  }

  function shouldIgnoreSwipeForTextSelection(doc: Document, rootElement: HTMLElement): boolean {
    const activeEl = activeElement(doc);
    if (activeEl && contains(rootElement, activeEl) && isTextSelectionControl(activeEl)) {
      const { selectionStart, selectionEnd } = activeEl;
      if (selectionStart != null && selectionEnd != null && selectionStart < selectionEnd) {
        return true;
      }
    }

    const selection = doc.getSelection?.();
    if (!selection || selection.isCollapsed) {
      return false;
    }

    return (
      selection.containsNode(rootElement, true) ||
      hasSelectionEndpointWithin(selection, rootElement)
    );
  }

  function isTouchOnRangeInput(event: TouchEvent): boolean {
    const win = ownerWindow(event.currentTarget as Element | null);
    return event
      .composedPath()
      .some((target) => target instanceof win.HTMLInputElement && target.type === 'range');
  }

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerViewportProps = $props();

  const store = useDialogRootContext();
  const drawer = useDrawerRootContext();
  const providerContext = useDrawerProviderContext();
  const snapPointsState = createDrawerSnapPoints();
  const virtualKeyboard = useDrawerVirtualKeyboardContext();

  const visualStateStore = providerContext?.visualStateStore;
  const nestedDrawerOpen = $derived(store.nestedOpenDrawerCount > 0);
  const crossScrollAxis = $derived<ScrollAxis>(
    drawer.swipeDirection === 'left' || drawer.swipeDirection === 'right'
      ? 'vertical'
      : 'horizontal',
  );

  let swipeRelease = $state<number | null>(null);

  let pendingSwipeCloseSnapPoint: DrawerSnapPoint | null | undefined = undefined;
  const controlledDismissFrame = createAnimationFrame();

  let swipingFlag = false;
  let swipingBackdropElement: HTMLElement | null = null;
  let lastBackdropElement: HTMLElement | null = null;
  let nestedSwipeActive = false;
  // Set by a pen `pointerdown` until that pointer ends or its compatibility `touchstart` arrives.
  let ignoreNextTouchStartFromPen = false;
  // Lets a touch that started inside the popup keep activating the swipe after it leaves it.
  let touchStartedInPopup = false;

  const snapPointRange = $derived.by(() => {
    const snapPoints = snapPointsState.snapPoints;
    const resolvedSnapPoints = snapPointsState.resolvedSnapPoints;
    const swipeDirection = drawer.swipeDirection;
    if (
      !snapPoints ||
      snapPoints.length < 2 ||
      resolvedSnapPoints.length < 2 ||
      (swipeDirection !== 'down' && swipeDirection !== 'up')
    ) {
      return null;
    }

    const offsets = resolvedSnapPoints.map((point) => point.offset).sort((a, b) => a - b);
    const minOffset = offsets[0]!;
    const nextOffset = offsets[1]!;
    const range = nextOffset - minOffset;

    return { minOffset, range };
  });

  const snapPointProgress = $derived.by(() => {
    const activeOffset = snapPointsState.activeSnapPointOffset;
    if (!snapPointRange || activeOffset === null) {
      return null;
    }

    return clamp((activeOffset - snapPointRange.minOffset) / snapPointRange.range, 0, 1);
  });

  const hasSnapPoints = $derived(
    snapPointsState.snapPoints != null && snapPointsState.snapPoints.length > 0,
  );

  const swipeDirections = $derived.by<SwipeDirection[]>(() => {
    const swipeDirection = drawer.swipeDirection;
    const dirs: SwipeDirection[] = [swipeDirection];
    if (hasSnapPoints && (swipeDirection === 'down' || swipeDirection === 'up')) {
      dirs.push(swipeDirection === 'down' ? 'up' : 'down');
    }

    return dirs;
  });

  function setSwipeDismissed(dismissed: boolean): void {
    store.popupElement?.toggleAttribute('data-swipe-dismiss', dismissed);
    store.backdropElement?.toggleAttribute('data-swipe-dismiss', dismissed);
  }

  function clearSwipeRelease(): void {
    setSwipeDismissed(false);
    store.popupElement?.removeAttribute('data-ending-style');
    swipeRelease = null;
  }

  $effect.pre(() => {
    store.backdropElement?.style.setProperty(DRAWER_SWIPE_STRENGTH_VAR, `${swipeRelease ?? 1}`);
  });

  function finishNestedSwipe(): void {
    if (!nestedSwipeActive) {
      return;
    }

    nestedSwipeActive = false;
    drawer.notifyParentSwipingChange?.(false);
  }

  function applySwipeProgress(resolvedProgress: number, notifyParent: boolean): void {
    const isActive = store.open && !store.nested;
    const swipeProgress = isActive ? resolvedProgress : 0;
    const nestedSwipeProgress = store.open ? resolvedProgress : 0;

    if (notifyParent && drawer.notifyParentSwipeProgressChange) {
      drawer.notifyParentSwipeProgressChange(nestedSwipeProgress);

      if (nestedSwipeProgress <= 0) {
        finishNestedSwipe();
      }
    }

    const frontmostHeight = drawer.frontmostHeight;
    visualStateStore?.set({
      swipeProgress,
      frontmostHeight: swipeProgress > 0 ? frontmostHeight : 0,
    });

    const backdropElement = store.backdropElement;
    if (!backdropElement) {
      return;
    }

    const showProgress = isActive && swipeProgress > 0;
    backdropElement.style.setProperty(
      DRAWER_SWIPE_PROGRESS_VAR,
      showProgress ? `${swipeProgress}` : '0',
    );
    if (showProgress && frontmostHeight > 0) {
      backdropElement.style.setProperty(DRAWER_HEIGHT_VAR, `${frontmostHeight}px`);
    } else {
      backdropElement.style.removeProperty(DRAWER_HEIGHT_VAR);
    }
  }

  function resolveSwipeRelease(
    popupElement: HTMLElement,
    direction: SwipeDirection,
    deltaX: number,
    deltaY: number,
    velocityX: number,
    velocityY: number,
    releaseVelocityX: number,
    releaseVelocityY: number,
  ): number | null {
    const size = getBaseSwipeSize(popupElement, direction);
    if (size <= 0) {
      return null;
    }

    // The snap point base offset shifts the popup along the dismiss direction for both
    // `down` (+offset) and `up` (-offset), so it always adds to the directional translation.
    // Snap points only apply to those two directions.
    const snapPointBaseOffset = hasSnapPoints ? (snapPointsState.activeSnapPointOffset ?? 0) : 0;
    const translationAlongDirection =
      snapPointBaseOffset + getDisplacement(direction, deltaX, deltaY);
    const remainingDistance = Math.max(0, size - translationAlongDirection);
    if (remainingDistance <= 0) {
      return null;
    }

    const releaseVelocity = getDisplacement(direction, releaseVelocityX, releaseVelocityY);
    const directionalVelocity =
      Math.abs(releaseVelocity) > 0
        ? releaseVelocity
        : getDisplacement(direction, velocityX, velocityY);
    if (directionalVelocity <= MIN_SWIPE_RELEASE_VELOCITY) {
      return null;
    }

    const clampedVelocity = clamp(
      directionalVelocity,
      MIN_SWIPE_RELEASE_VELOCITY,
      MAX_SWIPE_RELEASE_VELOCITY,
    );
    const durationMs = clamp(
      remainingDistance / clampedVelocity,
      MIN_SWIPE_RELEASE_DURATION_MS,
      MAX_SWIPE_RELEASE_DURATION_MS,
    );
    const normalizedDuration =
      (durationMs - MIN_SWIPE_RELEASE_DURATION_MS) /
      (MAX_SWIPE_RELEASE_DURATION_MS - MIN_SWIPE_RELEASE_DURATION_MS);
    return (
      MIN_SWIPE_RELEASE_SCALAR +
      normalizedDuration * (MAX_SWIPE_RELEASE_SCALAR - MIN_SWIPE_RELEASE_SCALAR)
    );
  }

  function updateNestedSwipeActive(details?: SwipeDismissProgressDetails): void {
    if (nestedSwipeActive || !details) {
      return;
    }

    const direction = details.direction ?? drawer.swipeDirection;
    const delta = getDisplacement(direction, details.deltaX, details.deltaY);
    if (Math.abs(delta) < MIN_SWIPE_THRESHOLD) {
      return;
    }

    nestedSwipeActive = true;
    drawer.notifyParentSwipingChange?.(true);
  }

  const swipe = createSwipeDismiss({
    enabled: () => store.mounted && !nestedDrawerOpen,
    directions: () => swipeDirections,
    getElement: () => store.popupElement,
    ignoreSelectorWhenTouch: false,
    ignoreScrollableAncestors: true,
    // Snap point navigation in the opposite direction never takes over from a scroll container.
    scrollEdgeDirections: () => [drawer.swipeDirection],
    movementCssVars: {
      x: DRAWER_SWIPE_MOVEMENT_X_VAR,
      y: DRAWER_SWIPE_MOVEMENT_Y_VAR,
    },
    onSwipeStart(event) {
      if ('touches' in event || event.pointerType === 'touch') {
        return;
      }

      const popupElement = store.popupElement;
      const selection = ownerDocument(popupElement).getSelection?.();
      if (
        selection &&
        !selection.isCollapsed &&
        hasSelectionEndpointWithin(selection, popupElement)
      ) {
        selection.removeAllRanges();
      }
    },
    onSwipingChange(swiping) {
      swipingFlag = swiping;
      const backdropEl = store.backdropElement;
      if (swiping && backdropEl) {
        swipingBackdropElement = backdropEl;
      }
      setBackdropSwipingAttribute(backdropEl, swiping);
      if (!swiping) {
        if (swipingBackdropElement && swipingBackdropElement !== backdropEl) {
          setBackdropSwipingAttribute(swipingBackdropElement, false);
        }
        swipingBackdropElement = null;
      }

      if (!swiping && !drawer.notifyParentSwipeProgressChange) {
        finishNestedSwipe();
      }
    },
    swipeThreshold({ element, direction }) {
      return getBaseSwipeThreshold(element, direction);
    },
    canStart(position, details) {
      const popupElement = store.popupElement;
      if (!popupElement) {
        return false;
      }

      const nativeEvent = details.nativeEvent;
      const touchLike = 'touches' in nativeEvent || nativeEvent.pointerType === 'touch';
      const touchInPopup = touchLike && touchStartedInPopup;

      const elementAtPoint = getElementAtPoint(popupElement.getRootNode(), position.x, position.y);
      // Activation can be deferred until after a touch that started inside has left the popup.
      if (!touchInPopup && !contains(popupElement, elementAtPoint)) {
        return false;
      }

      if (
        touchLike &&
        shouldIgnoreSwipeForTextSelection(popupElement.ownerDocument, popupElement)
      ) {
        return false;
      }

      return true;
    },
    onProgress(progress, details) {
      const swiping = swipingFlag;

      if (swiping) {
        updateNestedSwipeActive(details);
      }

      if (swiping && drawer.swipeDirection === 'down' && hasSnapPoints && details) {
        const popupElement = store.popupElement;
        if (popupElement) {
          popupElement.style.removeProperty('transform');
          popupElement.style.setProperty(
            DRAWER_SWIPE_MOVEMENT_Y_VAR,
            `${getSnapPointSwipeMovement(snapPointsState.activeSnapPointOffset ?? 0, details.deltaY)}px`,
          );
        }
      }

      let resolvedProgress = progress;
      const popupHeight = snapPointsState.popupHeight;
      if (snapPointRange && popupHeight > 0) {
        const baseOffset = snapPointsState.activeSnapPointOffset ?? snapPointRange.minOffset;

        // Outside a drag the hook still reports the last drag deltas, both after a release and
        // on a gesture that never started (e.g. a press inside `Drawer.Content`). Recomputing
        // from them would re-apply drag progress to a drawer that rests on its snap point.
        if (swiping && details && Number.isFinite(details.deltaY)) {
          resolvedProgress = clamp(
            (clamp(baseOffset + details.deltaY, 0, popupHeight) - snapPointRange.minOffset) /
              snapPointRange.range,
            0,
            1,
          );
        } else if (snapPointProgress !== null) {
          resolvedProgress = snapPointProgress;
        }
      }

      // A parent drawer follows an active drag only, so drop it back to zero once the drag ends.
      if (!swiping) {
        drawer.notifyParentSwipeProgressChange?.(0);
        finishNestedSwipe();
      }

      applySwipeProgress(resolvedProgress, swiping);
    },
    onRelease({
      event,
      deltaX,
      deltaY,
      direction,
      velocityX,
      velocityY,
      releaseVelocityX,
      releaseVelocityY,
    }) {
      const popupElement = store.popupElement;
      if (!popupElement) {
        clearSwipeRelease();
        return undefined;
      }
      const releasePopupElement = popupElement;

      function startSwipeRelease(resolvedDirection: SwipeDirection) {
        // Start ending transition styles earlier and synchronously to prevent a period where
        // the popup appears stuck on release before the actual closing animation starts.
        finishNestedSwipe();
        setSwipeDismissed(true);

        releasePopupElement.style.removeProperty('transition');
        releasePopupElement.setAttribute('data-ending-style', '');
        flushSync(() => {
          swipeRelease = resolveSwipeRelease(
            releasePopupElement,
            resolvedDirection,
            deltaX,
            deltaY,
            velocityX,
            velocityY,
            releaseVelocityX,
            releaseVelocityY,
          );
        });
      }

      const resolvedSnapPoints = snapPointsState.resolvedSnapPoints;
      const swipeDirection = drawer.swipeDirection;
      const popupHeight = snapPointsState.popupHeight;

      if (!hasSnapPoints) {
        if (!direction) {
          clearSwipeRelease();
          return undefined;
        }

        const directionalDelta = getDisplacement(direction, deltaX, deltaY);
        if (directionalDelta <= 0) {
          clearSwipeRelease();
          return false;
        }

        const shouldClose =
          getDisplacement(direction, velocityX, velocityY) >= FAST_SWIPE_VELOCITY ||
          directionalDelta > getBaseSwipeThreshold(releasePopupElement, direction);
        if (!shouldClose) {
          clearSwipeRelease();
          return false;
        }

        startSwipeRelease(direction);
        return direction;
      }

      if (swipeDirection !== 'down' && swipeDirection !== 'up') {
        clearSwipeRelease();
        return undefined;
      }

      if (!popupHeight) {
        clearSwipeRelease();
        return false;
      }

      if (resolvedSnapPoints.length === 0) {
        clearSwipeRelease();
        return undefined;
      }

      // `swipeDirection` is `down` or `up` here, so these are `deltaY`/`velocityY` or their negation.
      const dragDelta = getDisplacement(swipeDirection, deltaX, deltaY);
      const dragDirection = Math.sign(dragDelta);
      let resolvedDirectionalVelocity = getDisplacement(
        swipeDirection,
        releaseVelocityX,
        releaseVelocityY,
      );
      if (dragDirection !== 0 && Math.abs(dragDelta) >= MIN_SWIPE_THRESHOLD) {
        const velocityDirection = Math.sign(resolvedDirectionalVelocity);
        if (velocityDirection !== 0 && velocityDirection !== dragDirection) {
          // Ignore touch reversals that would otherwise flip the snap decision.
          resolvedDirectionalVelocity = getDisplacement(swipeDirection, velocityX, velocityY);
        }
      }

      const currentOffset = snapPointsState.activeSnapPointOffset ?? 0;
      const dragTargetOffset = clamp(currentOffset + dragDelta, 0, popupHeight);
      const velocityOffset =
        Math.abs(resolvedDirectionalVelocity) >= SNAP_VELOCITY_THRESHOLD
          ? clamp(resolvedDirectionalVelocity, -MAX_SNAP_VELOCITY, MAX_SNAP_VELOCITY) *
            SNAP_VELOCITY_MULTIPLIER
          : 0;
      const targetOffset = drawer.snapToSequentialPoints
        ? dragTargetOffset
        : clamp(dragTargetOffset + velocityOffset, 0, popupHeight);
      const snapPointEventDetails = createChangeEventDetails(REASONS.swipe, event);

      const settleInPlace = (): false => {
        // Reset nested swipe state now: the hook's trailing progress update is deduped
        // when the drag never produced dismissal progress, so it may not fire.
        applySwipeProgress(0, true);
        clearSwipeRelease();
        return false;
      };

      const settleOnSnapPoint = (snapPoint: ResolvedDrawerSnapPoint): false => {
        snapPointsState.setActiveSnapPoint(snapPoint.value, snapPointEventDetails);
        return settleInPlace();
      };

      const closeFromSnapPoints = (fallbackSnapPoint: ResolvedDrawerSnapPoint) => {
        // An unattributed gesture (e.g. a mostly horizontal flick) may settle on a snap
        // point but never dismisses the drawer.
        if (!direction) {
          return settleOnSnapPoint(fallbackSnapPoint);
        }
        const previousSnapPoint = snapPointsState.activeSnapPoint;
        snapPointsState.setActiveSnapPoint(null, snapPointEventDetails);
        if (snapPointEventDetails.isCanceled) {
          // A canceled null snap point rejects dismissal before exit styles start.
          return settleInPlace();
        }
        pendingSwipeCloseSnapPoint = previousSnapPoint;
        startSwipeRelease(swipeDirection);
        return swipeDirection;
      };

      if (drawer.snapToSequentialPoints) {
        const orderedSnapPoints = [...resolvedSnapPoints].sort(
          (first, second) => first.offset - second.offset,
        );
        const orderedOffsets = orderedSnapPoints.map((point) => point.offset);
        const currentIndex = closestSnapPointIndex(orderedOffsets, currentOffset);
        let targetSnapPoint =
          orderedSnapPoints[closestSnapPointIndex(orderedOffsets, targetOffset)]!;

        const velocityDirection = Math.sign(resolvedDirectionalVelocity);
        const shouldAdvance =
          dragDirection !== 0 &&
          velocityDirection !== 0 &&
          velocityDirection === dragDirection &&
          Math.abs(resolvedDirectionalVelocity) >= SNAP_VELOCITY_THRESHOLD;
        let effectiveTargetOffset = targetOffset;

        if (shouldAdvance) {
          const adjacentIndex = clamp(
            currentIndex + dragDirection,
            0,
            orderedSnapPoints.length - 1,
          );
          if (adjacentIndex !== currentIndex) {
            const adjacentPoint = orderedSnapPoints[adjacentIndex]!;
            const shouldForceAdjacent =
              dragDirection > 0
                ? targetOffset < adjacentPoint.offset
                : targetOffset > adjacentPoint.offset;
            if (shouldForceAdjacent) {
              targetSnapPoint = adjacentPoint;
              effectiveTargetOffset = adjacentPoint.offset;
            }
          } else if (dragDirection > 0) {
            return closeFromSnapPoints(targetSnapPoint);
          }
        }

        const closeDistance = Math.abs(effectiveTargetOffset - popupHeight);
        const snapDistance = Math.abs(effectiveTargetOffset - targetSnapPoint.offset);
        if (closeDistance < snapDistance) {
          return closeFromSnapPoints(targetSnapPoint);
        }

        return settleOnSnapPoint(targetSnapPoint);
      }

      const closestSnapPoint =
        resolvedSnapPoints[
          closestSnapPointIndex(
            resolvedSnapPoints.map((point) => point.offset),
            targetOffset,
          )
        ]!;

      if (resolvedDirectionalVelocity >= FAST_SWIPE_VELOCITY && dragDelta > 0) {
        return closeFromSnapPoints(closestSnapPoint);
      }

      const closeDistance = Math.abs(targetOffset - popupHeight);
      if (closeDistance < Math.abs(targetOffset - closestSnapPoint.offset)) {
        return closeFromSnapPoints(closestSnapPoint);
      }

      return settleOnSnapPoint(closestSnapPoint);
    },
    onDismiss(event) {
      visualStateStore?.set({ swipeProgress: 0, frontmostHeight: 0 });

      const backdropElement = store.backdropElement;
      if (backdropElement) {
        backdropElement.style.setProperty(DRAWER_SWIPE_PROGRESS_VAR, '0');
        backdropElement.style.removeProperty(DRAWER_HEIGHT_VAR);
      }

      const dismissEventDetails = createChangeEventDetails(REASONS.swipe, event);
      store.setOpen(false, dismissEventDetails as any);

      const restorePendingSnapPoint = () => {
        const pendingSnapPoint = pendingSwipeCloseSnapPoint;
        if (pendingSnapPoint !== undefined) {
          snapPointsState.setActiveSnapPoint(
            pendingSnapPoint,
            createChangeEventDetails(REASONS.swipe, event),
          );
        }
        pendingSwipeCloseSnapPoint = undefined;
      };

      if (dismissEventDetails.isCanceled) {
        restorePendingSnapPoint();
        swipe.reset();
        clearSwipeRelease();
        return;
      }

      if (store.open) {
        controlledDismissFrame.request(() => {
          if (store.open) {
            restorePendingSnapPoint();
            clearSwipeRelease();
            swipe.reset();
          } else {
            pendingSwipeCloseSnapPoint = undefined;
          }
        });
        return;
      }

      pendingSwipeCloseSnapPoint = undefined;
      setSwipeDismissed(true);
    },
  });

  $effect(() => {
    const rootElement = store.viewportElement ?? store.popupElement;
    // A non-passive document listener makes all touch scrolling wait on the main thread.
    if (!rootElement || !store.open || !store.mounted) {
      return undefined;
    }

    const resolvedRootElement: HTMLElement = rootElement;
    const doc = ownerDocument(resolvedRootElement);

    function handleNativeTouchMove(event: TouchEvent) {
      // The virtual keyboard provider observes the move to tell a tap apart from a drag.
      // It must run even when the swipe gesture below claims the event with
      // `stopPropagation()`, which would otherwise prevent delegated handlers
      // (and the provider) from ever seeing the move.
      virtualKeyboard?.onTouchMove(event);

      if (nestedDrawerOpen || shouldIgnoreSwipeForTextSelection(doc, resolvedRootElement)) {
        return;
      }

      swipe.moveNative(event, resolvedRootElement);
    }

    return addEventListener(doc, 'touchmove', handleNativeTouchMove, {
      passive: false,
      capture: true,
    });
  });

  $effect.pre(() => {
    const _range = snapPointRange;
    const _swiping = swipe.swiping;
    const _open = store.open;
    const _nested = store.nested;
    const _progress = snapPointProgress;
    const _height = drawer.frontmostHeight;
    void _height;

    if (!_range || _swiping) {
      return;
    }

    untrack(() => {
      applySwipeProgress(!_open || _nested ? 0 : (_progress ?? 0), false);
    });
  });

  $effect.pre(() => {
    const notify = drawer.notifyParentSwipeProgressChange;
    if (!notify) {
      return undefined;
    }

    if (!store.open) {
      notify(0);
    }

    return () => {
      notify(0);
    };
  });

  $effect.pre(() => {
    if (store.open) {
      untrack(() => {
        // Skip `resetSwipe` while `Drawer.SwipeArea` is driving the open: it zeroes the popup's
        // `--swipe-movement-*` (via `syncDragStyles(false)`), flashing it fully open for a frame.
        // `clearSwipeRelease` doesn't touch those vars, so always run it to clear any leftover
        // release state from a prior dismiss (e.g. when the popup is kept mounted).
        if (!drawer.swipeAreaActiveRef.current) {
          swipe.reset();
        }
        clearSwipeRelease();
      });
    }
  });

  $effect.pre(() => {
    if (store.backdropElement) {
      lastBackdropElement = store.backdropElement;
    }
  });

  $effect.pre(() => {
    return () => {
      visualStateStore?.set({ swipeProgress: 0, frontmostHeight: 0 });
      setBackdropSwipingAttribute(swipingBackdropElement, false);
      setBackdropSwipingAttribute(lastBackdropElement, false);
      setBackdropSwipingAttribute(store.backdropElement, false);
      swipingBackdropElement = null;
      lastBackdropElement = null;
      finishNestedSwipe();
    };
  });

  setDrawerViewportContext({
    get swiping() {
      return swipe.swiping;
    },
    getDragStyles: swipe.getDragStyles,
    get swipeStrength() {
      return swipeRelease;
    },
    setSwipeDismissed,
  });

  function resetTouchTrackingState(): void {
    touchStartedInPopup = false;
    ignoreNextTouchStartFromPen = false;
  }

  // The hook ends the gesture the same way for `pointerup` and `pointercancel`.
  function handlePointerEnd(event: PointerEvent): void {
    ignoreNextTouchStartFromPen = false;
    if (event.pointerType !== 'touch') {
      swipe.getPointerProps().onpointerup?.(event);
    }
  }

  const mergedViewportProps = $derived(
    mergeProps(restProps, {
      onpointerdown(event: PointerEvent) {
        if (!isEventTargetWithin(event, event.currentTarget as Node)) {
          return;
        }

        ignoreNextTouchStartFromPen = event.pointerType === 'pen';

        if (!store.open || !store.mounted || nestedDrawerOpen) {
          return;
        }

        const elementAtPoint = getElementAtPoint(
          (event.currentTarget as Element).getRootNode(),
          event.clientX,
          event.clientY,
        );
        // Pointer drags capture the pointer on press, so they can't wait to see which axis the
        // gesture takes; any `data-base-ui-swipe-ignore` value ignores them.
        if (closest(elementAtPoint, POINTER_SWIPE_IGNORE_SELECTOR)) {
          return;
        }

        if (event.pointerType === 'touch') {
          return;
        }

        swipe.getPointerProps().onpointerdown?.(event);
      },
      onpointermove(event: PointerEvent) {
        if (event.pointerType === 'touch') {
          return;
        }

        swipe.getPointerProps().onpointermove?.(event);
      },
      onpointerup: handlePointerEnd,
      onpointercancel: handlePointerEnd,
      ontouchstart(event: TouchEvent) {
        touchStartedInPopup = false;

        if (ignoreNextTouchStartFromPen) {
          ignoreNextTouchStartFromPen = false;
          return;
        }

        if (!store.open || !store.mounted || nestedDrawerOpen) {
          return;
        }

        const touch = event.touches[0];
        if (!touch || isTouchOnRangeInput(event)) {
          return;
        }

        const rootElement = event.currentTarget as HTMLElement;
        const elementAtPoint = getElementAtPoint(
          rootElement.getRootNode(),
          touch.clientX,
          touch.clientY,
        );
        const eventTarget = getTarget(event);
        const target = isElement(eventTarget) ? eventTarget : rootElement;
        if (!contains(rootElement, target)) {
          return;
        }

        virtualKeyboard?.onTouchStart(event);

        // `x`/`y` hand touch drags along that axis to the element. Any value other than the
        // cross-axis one ignores the swipe outright; `createSwipeDismiss` arbitrates a cross-axis
        // element like a native cross-axis scroller.
        if (
          closest(
            elementAtPoint,
            `${BASE_UI_SWIPE_IGNORE_SELECTOR}:not(${AXIS_SWIPE_IGNORE_SELECTORS[crossScrollAxis]})`,
          )
        ) {
          return;
        }

        touchStartedInPopup = contains(store.popupElement, elementAtPoint);
        swipe.getTouchProps().ontouchstart?.(event);
      },
      ontouchend(event: TouchEvent) {
        virtualKeyboard?.onTouchEnd(event);
        resetTouchTrackingState();
        swipe.getTouchProps().ontouchend?.(event);
      },
      ontouchcancel(event: TouchEvent) {
        virtualKeyboard?.onTouchCancel();
        resetTouchTrackingState();
        swipe.getTouchProps().ontouchcancel?.(event);
      },
      // Drawer popups use drawer-specific nested state attributes.
      // Suppress DialogViewport's generic nested dialog attribute.
      'data-nested-dialog-open': undefined,
    }),
  );
</script>

<DialogViewport {render} class={classProp} style={styleProp} bind:ref {...mergedViewportProps}>
  {@render children?.()}
</DialogViewport>
