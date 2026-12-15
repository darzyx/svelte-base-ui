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
    createSwipeDismiss,
    getDisplacement,
    type SwipeDirection,
    type SwipeDismissProgressDetails,
  } from '../utils/createSwipeDismiss.svelte.js';
  import { findScrollableTouchTarget, type ScrollAxis } from '../utils/scrollable.js';
  import { getElementAtPoint } from '../utils/getElementAtPoint.js';
  import {
    BASE_UI_SWIPE_IGNORE_ATTRIBUTE,
    BASE_UI_SWIPE_IGNORE_SELECTOR,
    DRAWER_CONTENT_ATTRIBUTE,
    DRAWER_HEIGHT_VAR,
    DRAWER_SWIPE_MOVEMENT_X_VAR,
    DRAWER_SWIPE_MOVEMENT_Y_VAR,
    DRAWER_SWIPE_PROGRESS_VAR,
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
  const AXIS_LOCK_SLOP = 6;
  const AXIS_LOCK_BIAS = 2;
  const DRAWER_CONTENT_SELECTOR = `[${DRAWER_CONTENT_ATTRIBUTE}]`;
  const AXIS_SWIPE_IGNORE_SELECTORS: Record<ScrollAxis, string> = {
    horizontal: `[${BASE_UI_SWIPE_IGNORE_ATTRIBUTE}="x"]`,
    vertical: `[${BASE_UI_SWIPE_IGNORE_ATTRIBUTE}="y"]`,
  };

  interface TouchScrollState {
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    startedInPopup: boolean;
    scrollTarget: HTMLElement | null;
    hasCrossAxisGestureTarget: boolean;
    allowSwipe: boolean | null;
    preserveNativeCrossAxisScroll: boolean;
    drawerAxisAttributed: boolean;
  }

  function setBackdropSwipingAttribute(
    backdropElement: HTMLElement | null,
    swiping: boolean,
  ): void {
    backdropElement?.toggleAttribute('data-swiping', swiping);
  }

  function isSwipeIgnoredTarget(target: Element | null): boolean {
    return Boolean(closest(target, BASE_UI_SWIPE_IGNORE_SELECTOR));
  }

  function isDrawerContentTarget(target: Element | null): boolean {
    return Boolean(closest(target, DRAWER_CONTENT_SELECTOR));
  }

  function getBaseSwipeSize(element: HTMLElement, direction: SwipeDirection): number {
    return direction === 'left' || direction === 'right'
      ? element.offsetWidth
      : element.offsetHeight;
  }

  function getBaseSwipeThreshold(element: HTMLElement, direction: SwipeDirection): number {
    return Math.max(getBaseSwipeSize(element, direction) * 0.5, MIN_SWIPE_THRESHOLD);
  }

  function isRangeInput(
    target: EventTarget | null,
    win: ReturnType<typeof ownerWindow>,
  ): target is HTMLInputElement {
    return target instanceof win.HTMLInputElement && target.type === 'range';
  }

  function isTextSelectionControl(
    target: Element,
  ): target is HTMLInputElement | HTMLTextAreaElement {
    return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
  }

  function hasExpandedSelectionWithinTarget(selection: Selection, target: Element): boolean {
    const anchorElement = isElement(selection.anchorNode)
      ? selection.anchorNode
      : selection.anchorNode?.parentElement;
    const focusElement = isElement(selection.focusNode)
      ? selection.focusNode
      : selection.focusNode?.parentElement;

    return (
      selection.containsNode(target, true) ||
      contains(target, anchorElement) ||
      contains(target, focusElement)
    );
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

    return hasExpandedSelectionWithinTarget(selection, rootElement);
  }

  function isEventOnRangeInput(event: TouchEvent, win: ReturnType<typeof ownerWindow>): boolean {
    return event.composedPath().some((pathTarget) => isRangeInput(pathTarget, win));
  }

  function updateTouchScrollPosition(touchState: TouchScrollState, touch: Touch): void {
    touchState.lastX = touch.clientX;
    touchState.lastY = touch.clientY;
  }

  function shouldYieldTouchMove(
    touchState: TouchScrollState,
    event: TouchEvent,
    touch: Touch,
    isVerticalScrollAxis: boolean,
  ): boolean {
    if (touchState.preserveNativeCrossAxisScroll) {
      return true;
    }

    if (
      touchState.drawerAxisAttributed ||
      touchState.allowSwipe === true ||
      !touchState.hasCrossAxisGestureTarget
    ) {
      return false;
    }

    if (!event.cancelable) {
      touchState.preserveNativeCrossAxisScroll = true;
      return true;
    }

    const drawerAxisGestureDelta = isVerticalScrollAxis
      ? touch.clientY - touchState.startY
      : touch.clientX - touchState.startX;
    const crossAxisGestureDelta = isVerticalScrollAxis
      ? touch.clientX - touchState.startX
      : touch.clientY - touchState.startY;
    const absDrawerAxisGestureDelta = Math.abs(drawerAxisGestureDelta);
    const absCrossAxisGestureDelta = Math.abs(crossAxisGestureDelta);

    if (
      absCrossAxisGestureDelta >= AXIS_LOCK_SLOP &&
      absCrossAxisGestureDelta > absDrawerAxisGestureDelta + AXIS_LOCK_BIAS
    ) {
      touchState.preserveNativeCrossAxisScroll = true;
      return true;
    }

    if (absDrawerAxisGestureDelta >= AXIS_LOCK_SLOP) {
      touchState.drawerAxisAttributed = true;
      return false;
    }

    return true;
  }

  function getScrollMetrics(scrollTarget: HTMLElement, axis: ScrollAxis) {
    if (axis === 'vertical') {
      const max = Math.max(0, scrollTarget.scrollHeight - scrollTarget.clientHeight);
      return { offset: scrollTarget.scrollTop, max };
    }

    const max = Math.max(0, scrollTarget.scrollWidth - scrollTarget.clientWidth);
    return { offset: scrollTarget.scrollLeft, max };
  }

  function hasScrollableContentOnAxis(scrollTarget: HTMLElement, axis: ScrollAxis): boolean {
    return getScrollMetrics(scrollTarget, axis).max > 0;
  }

  function shouldDismissFromStartEdge(direction: SwipeDirection, axis: ScrollAxis): boolean {
    return axis === 'vertical' ? direction === 'down' : direction === 'right';
  }

  function isAtSwipeStartEdge(
    scrollTarget: HTMLElement,
    axis: ScrollAxis,
    direction: SwipeDirection,
  ): boolean {
    const dismissFromStartEdge = shouldDismissFromStartEdge(direction, axis);
    const { offset, max } = getScrollMetrics(scrollTarget, axis);
    return dismissFromStartEdge ? offset <= 0 : offset >= max;
  }

  function canSwipeFromScrollEdgeOnMove(
    scrollTarget: HTMLElement,
    axis: ScrollAxis,
    direction: SwipeDirection,
    delta: number,
  ): boolean {
    const dismissFromStartEdge = shouldDismissFromStartEdge(direction, axis);
    const movingTowardDismiss = dismissFromStartEdge ? delta > 0 : delta < 0;
    if (!movingTowardDismiss) {
      return false;
    }

    return isAtSwipeStartEdge(scrollTarget, axis, direction);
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
  const scrollAxis = $derived<ScrollAxis>(
    drawer.swipeDirection === 'left' || drawer.swipeDirection === 'right'
      ? 'horizontal'
      : 'vertical',
  );
  const isVerticalScrollAxis = $derived(scrollAxis === 'vertical');
  const crossScrollAxis = $derived<ScrollAxis>(isVerticalScrollAxis ? 'horizontal' : 'vertical');

  let swipeRelease = $state<number | null>(null);

  let pendingSwipeCloseSnapPoint: DrawerSnapPoint | null | undefined = undefined;
  const controlledDismissFrame = createAnimationFrame();

  let swipingFlag = false;
  let swipingBackdropElement: HTMLElement | null = null;
  let lastBackdropElement: HTMLElement | null = null;
  let nestedSwipeActive = false;
  let lastPointerType = '';
  let ignoreNextTouchStartFromPen = false;
  let ignoreTouchSwipe = false;
  let touchScrollState: TouchScrollState | null = null;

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

  const swipeDirections = $derived.by<SwipeDirection[]>(() => {
    const snapPoints = snapPointsState.snapPoints;
    const swipeDirection = drawer.swipeDirection;
    if (
      snapPoints &&
      snapPoints.length > 0 &&
      (swipeDirection === 'down' || swipeDirection === 'up')
    ) {
      return swipeDirection === 'down' ? ['down', 'up'] : ['up', 'down'];
    }

    return [swipeDirection];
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

  function finishNestedSwipe(): void {
    if (!nestedSwipeActive) {
      return;
    }

    nestedSwipeActive = false;
    drawer.notifyParentSwipingChange?.(false);
  }

  function applySwipeProgress(
    resolvedProgress: number,
    shouldTrackProgress: boolean,
    notifyParent: boolean,
  ): void {
    const isActive = store.open && !store.nested && shouldTrackProgress;
    const swipeProgress = isActive ? resolvedProgress : 0;
    const nestedSwipeProgress = store.open && shouldTrackProgress ? resolvedProgress : 0;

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

    const snapPoints = snapPointsState.snapPoints;
    const snapPointBaseOffset =
      (direction === 'down' || direction === 'up') && snapPoints && snapPoints.length > 0
        ? (snapPointsState.activeSnapPointOffset ?? 0)
        : 0;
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
    movementCssVars: {
      x: DRAWER_SWIPE_MOVEMENT_X_VAR,
      y: DRAWER_SWIPE_MOVEMENT_Y_VAR,
    },
    onSwipeStart(event) {
      if ('touches' in event || event.pointerType === 'touch') {
        return;
      }

      const popupElement = store.popupElement;
      const doc = ownerDocument(popupElement);
      const selection = doc.getSelection?.();
      if (!selection || selection.isCollapsed) {
        return;
      }

      const anchorElement = isElement(selection.anchorNode)
        ? selection.anchorNode
        : selection.anchorNode?.parentElement;
      const focusElement = isElement(selection.focusNode)
        ? selection.focusNode
        : selection.focusNode?.parentElement;

      if (!contains(popupElement, anchorElement) && !contains(popupElement, focusElement)) {
        return;
      }

      selection.removeAllRanges();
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
      const touchState = touchLike ? touchScrollState : null;

      const doc = popupElement.ownerDocument;
      const elementAtPoint = getElementAtPoint(popupElement.getRootNode(), position.x, position.y);
      if (!touchState?.startedInPopup && !contains(popupElement, elementAtPoint)) {
        return false;
      }

      if (touchLike && shouldIgnoreSwipeForTextSelection(doc, popupElement)) {
        return false;
      }

      if (
        touchState?.hasCrossAxisGestureTarget &&
        !touchState.drawerAxisAttributed &&
        touchState.allowSwipe !== true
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

      const snapPoints = snapPointsState.snapPoints;
      const hasSnapPoints = Boolean(snapPoints && snapPoints.length > 0);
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
        const offsetToProgress = (nextOffset: number) =>
          clamp((nextOffset - snapPointRange.minOffset) / snapPointRange.range, 0, 1);

        if (swiping && details && Number.isFinite(details.deltaY)) {
          resolvedProgress = offsetToProgress(clamp(baseOffset + details.deltaY, 0, popupHeight));
        } else if (snapPointProgress !== null) {
          resolvedProgress = snapPointProgress;
        }
      }

      if (!swiping) {
        drawer.notifyParentSwipeProgressChange?.(0);
        finishNestedSwipe();
      }

      applySwipeProgress(resolvedProgress, true, swiping);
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

      const snapPoints = snapPointsState.snapPoints;
      const resolvedSnapPoints = snapPointsState.resolvedSnapPoints;
      const swipeDirection = drawer.swipeDirection;
      const popupHeight = snapPointsState.popupHeight;

      if (!snapPoints || snapPoints.length === 0) {
        if (!direction) {
          clearSwipeRelease();
          return undefined;
        }

        const directionalDelta = getDisplacement(direction, deltaX, deltaY);
        if (directionalDelta <= 0) {
          clearSwipeRelease();
          return false;
        }

        if (getDisplacement(direction, velocityX, velocityY) >= FAST_SWIPE_VELOCITY) {
          startSwipeRelease(direction);
          return true;
        }

        const shouldClose =
          directionalDelta > getBaseSwipeThreshold(releasePopupElement, direction);
        if (shouldClose) {
          startSwipeRelease(direction);
        } else {
          clearSwipeRelease();
        }
        return shouldClose;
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

      const dragDelta = swipeDirection === 'down' ? deltaY : -deltaY;
      const dragDirection = Math.sign(dragDelta);
      const releaseDirectionalVelocity =
        swipeDirection === 'down' ? releaseVelocityY : -releaseVelocityY;
      const fallbackDirectionalVelocity = swipeDirection === 'down' ? velocityY : -velocityY;
      let resolvedDirectionalVelocity = releaseDirectionalVelocity;
      if (dragDirection !== 0 && Math.abs(dragDelta) >= MIN_SWIPE_THRESHOLD) {
        const velocityDirection = Math.sign(resolvedDirectionalVelocity);
        if (velocityDirection !== 0 && velocityDirection !== dragDirection) {
          resolvedDirectionalVelocity = fallbackDirectionalVelocity;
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

      const settleInPlace = () => {
        applySwipeProgress(0, true, true);
        clearSwipeRelease();
        return false;
      };

      const settleOnSnapPoint = (snapPoint: ResolvedDrawerSnapPoint) => {
        snapPointsState.setActiveSnapPoint(snapPoint.value, snapPointEventDetails);
        return settleInPlace();
      };

      const closeFromSnapPoints = (fallbackSnapPoint: ResolvedDrawerSnapPoint) => {
        if (!direction) {
          return settleOnSnapPoint(fallbackSnapPoint);
        }
        const previousSnapPoint = snapPointsState.activeSnapPoint;
        snapPointsState.setActiveSnapPoint(null, snapPointEventDetails);
        if (snapPointEventDetails.isCanceled) {
          return settleInPlace();
        }
        pendingSwipeCloseSnapPoint = previousSnapPoint;
        startSwipeRelease(swipeDirection);
        return true;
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

      if (dismissEventDetails.isCanceled) {
        const pendingSnapPoint = pendingSwipeCloseSnapPoint;
        if (pendingSnapPoint !== undefined) {
          snapPointsState.setActiveSnapPoint(
            pendingSnapPoint,
            createChangeEventDetails(REASONS.swipe, event),
          );
        }

        pendingSwipeCloseSnapPoint = undefined;
        swipe.reset();
        clearSwipeRelease();
        return;
      }

      if (store.open) {
        const savedEvent = event;
        controlledDismissFrame.request(() => {
          if (store.open) {
            const pendingSnapPoint = pendingSwipeCloseSnapPoint;
            if (pendingSnapPoint !== undefined) {
              snapPointsState.setActiveSnapPoint(
                pendingSnapPoint,
                createChangeEventDetails(REASONS.swipe, savedEvent),
              );
            }
            pendingSwipeCloseSnapPoint = undefined;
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
    if (!rootElement || !store.open || !store.mounted) {
      return undefined;
    }

    const resolvedRootElement: HTMLElement = rootElement;
    const currentScrollAxis = scrollAxis;
    const currentIsVertical = isVerticalScrollAxis;
    const currentSwipeDirection = drawer.swipeDirection;
    const currentNestedDrawerOpen = nestedDrawerOpen;

    const doc = ownerDocument(resolvedRootElement);

    function processTouchMove(event: TouchEvent, touchState: TouchScrollState, touch: Touch) {
      const drawerAxisDelta = currentIsVertical
        ? touch.clientY - touchState.lastY
        : touch.clientX - touchState.lastX;

      if (event.touches.length === 2) {
        return;
      }

      const allowTouchMove = shouldIgnoreSwipeForTextSelection(doc, resolvedRootElement);

      if (allowTouchMove || currentNestedDrawerOpen) {
        return;
      }

      if (shouldYieldTouchMove(touchState, event, touch, currentIsVertical)) {
        return;
      }

      const scrollTarget = touchState.scrollTarget;
      if (!scrollTarget || scrollTarget === doc.documentElement || scrollTarget === doc.body) {
        if (event.cancelable) {
          event.preventDefault();
        }
        event.stopPropagation();
        swipe.moveNative(event, resolvedRootElement);
        return;
      }

      if (!hasScrollableContentOnAxis(scrollTarget, currentScrollAxis)) {
        if (event.cancelable) {
          event.preventDefault();
        }
        event.stopPropagation();
        return;
      }

      if (drawerAxisDelta !== 0) {
        const canSwipeFromScrollEdge = canSwipeFromScrollEdgeOnMove(
          scrollTarget,
          currentScrollAxis,
          currentSwipeDirection,
          drawerAxisDelta,
        );

        if (!touchState.allowSwipe) {
          if (event.cancelable && canSwipeFromScrollEdge) {
            touchState.allowSwipe = true;
            event.preventDefault();
          } else {
            touchState.allowSwipe = false;
          }
        } else if (event.cancelable) {
          event.preventDefault();
        }
      }

      if (touchState.allowSwipe === true) {
        event.stopPropagation();
        swipe.moveNative(event, resolvedRootElement);
      }
    }

    function handleNativeTouchMove(event: TouchEvent) {
      virtualKeyboard?.onTouchMove(event);

      if (ignoreTouchSwipe) {
        return;
      }

      const touchState = touchScrollState;
      const touch = event.touches[0];
      if (!touch || !touchState) {
        return;
      }

      processTouchMove(event, touchState, touch);
      updateTouchScrollPosition(touchState, touch);
    }

    return addEventListener(doc, 'touchmove', handleNativeTouchMove, {
      passive: false,
      capture: true,
    });
  });

  $effect.pre(() => {
    const _frontmost = drawer.frontmostHeight;
    const _open = store.open;
    const _nested = store.nested;
    const _progress = snapPointProgress;
    const _range = snapPointRange;
    const _swiping = swipe.swiping;
    void _frontmost;
    if (!_range || _swiping) {
      return;
    }

    applySwipeProgress(!_open || _nested ? 0 : (_progress ?? 0), true, false);
  });

  $effect.pre(() => {
    const notifyParent = drawer.notifyParentSwipeProgressChange;
    if (!notifyParent) {
      return undefined;
    }

    if (!store.open) {
      notifyParent(0);
    }

    return () => {
      notifyParent(0);
    };
  });

  $effect.pre(() => {
    if (store.open) {
      untrack(() => {
        if (!drawer.swipeAreaActiveRef.current) {
          swipe.reset();
        }
        clearSwipeRelease();
      });
    }
  });

  $effect.pre(() => {
    const backdropEl = store.backdropElement;
    if (backdropEl) {
      lastBackdropElement = backdropEl;
    }
  });

  $effect.pre(() => {
    return () => {
      visualStateStore?.set({ swipeProgress: 0, frontmostHeight: 0 });
      setBackdropSwipingAttribute(swipingBackdropElement, false);
      setBackdropSwipingAttribute(lastBackdropElement, false);
      setBackdropSwipingAttribute(
        untrack(() => store.backdropElement),
        false,
      );
      swipingBackdropElement = null;
      lastBackdropElement = null;
      finishNestedSwipe();
    };
  });

  setDrawerViewportContext({
    get swiping() {
      return swipe.swiping;
    },
    get swipeStrength() {
      return swipeRelease ?? null;
    },
    getDragStyles: swipe.getDragStyles,
    setSwipeDismissed,
  });

  function resetTouchSwipeState(ignoreSwipe: boolean): void {
    ignoreTouchSwipe = ignoreSwipe;
    touchScrollState = null;
  }

  function resetTouchTrackingState(): void {
    resetTouchSwipeState(false);
    lastPointerType = '';
    ignoreNextTouchStartFromPen = false;
  }

  function handlePointerEnd(event: PointerEvent): boolean {
    lastPointerType = '';
    return event.pointerType !== 'touch';
  }

  const swipePointerProps = $derived(swipe.getPointerProps());
  const swipeTouchProps = $derived(swipe.getTouchProps());

  const mergedViewportProps = $derived(
    mergeProps(restProps, {
      onpointerdown(event: PointerEvent) {
        lastPointerType = event.pointerType;
        ignoreNextTouchStartFromPen = event.pointerType === 'pen';

        if (!store.open || !store.mounted || nestedDrawerOpen) {
          return;
        }

        const currentTarget = event.currentTarget as HTMLElement;
        const elementAtPoint = getElementAtPoint(
          currentTarget.getRootNode(),
          event.clientX,
          event.clientY,
        );
        if (isSwipeIgnoredTarget(elementAtPoint) || isDrawerContentTarget(elementAtPoint)) {
          return;
        }

        if (event.pointerType === 'touch') {
          return;
        }

        swipePointerProps.onpointerdown?.(event);
      },
      onpointermove(event: PointerEvent) {
        if (event.pointerType === 'touch') {
          return;
        }

        swipePointerProps.onpointermove?.(event);
      },
      onpointerup(event: PointerEvent) {
        if (handlePointerEnd(event)) {
          swipePointerProps.onpointerup?.(event);
        }
      },
      onpointercancel(event: PointerEvent) {
        if (handlePointerEnd(event)) {
          swipePointerProps.onpointercancel?.(event);
        }
      },
      ontouchstart(event: TouchEvent) {
        const startedFromPenPointerDown = lastPointerType === 'pen' && ignoreNextTouchStartFromPen;
        if (startedFromPenPointerDown) {
          ignoreNextTouchStartFromPen = false;
          resetTouchSwipeState(false);
          return;
        }

        if (!store.open || !store.mounted || nestedDrawerOpen) {
          resetTouchSwipeState(false);
          return;
        }

        const touch = event.touches[0];
        if (!touch) {
          return;
        }

        const currentTarget = event.currentTarget as HTMLElement;
        if (isEventOnRangeInput(event, ownerWindow(currentTarget))) {
          resetTouchSwipeState(false);
          return;
        }

        const elementAtPoint = getElementAtPoint(
          currentTarget.getRootNode(),
          touch.clientX,
          touch.clientY,
        );
        const eventTarget = getTarget(event);
        const target = isElement(eventTarget) ? eventTarget : currentTarget;
        if (!contains(currentTarget, target)) {
          resetTouchSwipeState(true);
          return;
        }

        virtualKeyboard?.onTouchStart(event);

        if (
          closest(
            elementAtPoint,
            `${BASE_UI_SWIPE_IGNORE_SELECTOR}:not(${AXIS_SWIPE_IGNORE_SELECTORS[crossScrollAxis]})`,
          )
        ) {
          resetTouchSwipeState(true);
          return;
        }
        ignoreTouchSwipe = false;

        const scrollTarget = findScrollableTouchTarget(target, currentTarget, scrollAxis);
        const hasCrossAxisGestureTarget =
          findScrollableTouchTarget(target, currentTarget, crossScrollAxis) != null ||
          closest(elementAtPoint, AXIS_SWIPE_IGNORE_SELECTORS[crossScrollAxis]) != null;

        let allowSwipe: boolean | null = null;
        if (scrollTarget) {
          const canSwipeFromEdge = isAtSwipeStartEdge(
            scrollTarget,
            scrollAxis,
            drawer.swipeDirection,
          );
          allowSwipe = canSwipeFromEdge ? null : false;
        }

        touchScrollState = {
          startX: touch.clientX,
          startY: touch.clientY,
          lastX: touch.clientX,
          lastY: touch.clientY,
          startedInPopup: contains(store.popupElement, elementAtPoint),
          scrollTarget,
          hasCrossAxisGestureTarget,
          allowSwipe,
          preserveNativeCrossAxisScroll: false,
          drawerAxisAttributed: false,
        };

        swipeTouchProps.ontouchstart?.(event);
      },
      ontouchend(event: TouchEvent) {
        virtualKeyboard?.onTouchEnd(event);
        resetTouchTrackingState();
        swipeTouchProps.ontouchend?.(event);
      },
      ontouchcancel(event: TouchEvent) {
        virtualKeyboard?.onTouchCancel();
        resetTouchTrackingState();
        swipeTouchProps.ontouchcancel?.(event);
      },
      'data-nested-dialog-open': undefined,
    }),
  );
</script>

<DialogViewport bind:ref class={classProp} style={styleProp} {render} {...mergedViewportProps}>
  {@render children?.()}
</DialogViewport>
