import { clamp } from '../../utils/clamp.js';
import { ownerDocument } from '../../utils/owner.js';
import { closest, contains, getTarget } from '../../floating/index.js';
import { findScrollableAncestor, findScrollableTouchTarget, type ScrollAxis } from './scrollable.js';
import { getElementAtPoint } from './getElementAtPoint.js';
import { getElementTransform } from './getElementTransform.js';

export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

export type SwipeDismissProgressDetails = {
  deltaX: number;
  deltaY: number;
  direction: SwipeDirection | undefined;
};

export interface CreateSwipeDismissDetails {
  nativeEvent: PointerEvent | TouchEvent;
  direction: SwipeDirection | undefined;
}

export interface CreateSwipeDismissOptions {
  enabled: () => boolean;
  directions: () => SwipeDirection[];
  getElement: () => HTMLElement | null;
  movementCssVars: { x: string; y: string };
  swipeThreshold?:
    | number
    | ((details: { element: HTMLElement; direction: SwipeDirection }) => number)
    | undefined;
  canStart?:
    | ((position: { x: number; y: number }, details: CreateSwipeDismissDetails) => boolean)
    | undefined;
  ignoreScrollableAncestors?: boolean | undefined;
  ignoreSelectorWhenTouch?: boolean | undefined;
  trackDrag?: boolean | undefined;
  onSwipeStart?: ((event: PointerEvent | TouchEvent) => void) | undefined;
  onProgress?: ((progress: number, details?: SwipeDismissProgressDetails) => void) | undefined;
  onCancel?: ((event: PointerEvent | TouchEvent) => void) | undefined;
  onSwipingChange?: ((swiping: boolean) => void) | undefined;
  onRelease?:
    | ((details: {
        event: PointerEvent | TouchEvent;
        direction: SwipeDirection | undefined;
        deltaX: number;
        deltaY: number;
        velocityX: number;
        velocityY: number;
        releaseVelocityX: number;
        releaseVelocityY: number;
      }) => boolean | void)
    | undefined;
  onDismiss?:
    | ((event: PointerEvent | TouchEvent, details: { direction: SwipeDirection }) => void)
    | undefined;
}

export interface CreateSwipeDismissReturn {
  readonly swiping: boolean;
  readonly swipeDirection: SwipeDirection | undefined;
  readonly dragDismissed: boolean;
  getPointerProps: () => {
    onpointerdown?: ((event: PointerEvent) => void) | undefined;
    onpointermove?: ((event: PointerEvent) => void) | undefined;
    onpointerup?: ((event: PointerEvent) => void) | undefined;
    onpointercancel?: ((event: PointerEvent) => void) | undefined;
  };
  getTouchProps: () => {
    ontouchstart?: ((event: TouchEvent) => void) | undefined;
    ontouchmove?: ((event: TouchEvent) => void) | undefined;
    ontouchend?: ((event: TouchEvent) => void) | undefined;
    ontouchcancel?: ((event: TouchEvent) => void) | undefined;
  };
  moveNative: (nativeEvent: TouchEvent, currentTarget: HTMLElement) => void;
  getDragStyles: () => Record<string, string | undefined>;
  reset: () => void;
}

const DEFAULT_SWIPE_THRESHOLD = 40;
const REVERSE_CANCEL_THRESHOLD = 10;
const MIN_VELOCITY_DURATION_MS = 50;
const MIN_RELEASE_VELOCITY_DURATION_MS = 4;
const MAX_RELEASE_VELOCITY_AGE_MS = 80;
const MIN_VELOCITY_SAMPLE_DISTANCE = 1;
const DEFAULT_IGNORE_SELECTOR = 'button,a,input,select,textarea,label,[role="button"]';

export function getDisplacement(
  direction: SwipeDirection,
  deltaX: number,
  deltaY: number,
): number {
  switch (direction) {
    case 'up':
      return -deltaY;
    case 'down':
      return deltaY;
    case 'left':
      return -deltaX;
    case 'right':
      return deltaX;
    default:
      return 0;
  }
}

function getValidTimeStamp(timeStamp: number): number | null {
  return Number.isFinite(timeStamp) && timeStamp > 0 ? timeStamp : null;
}

function getDragTransform(dragOffset: { x: number; y: number }, scale: number): string {
  return `translate3d(${dragOffset.x}px,${dragOffset.y}px,0) scale(${scale})`;
}

function hasPrimaryMouseButton(buttons: number): boolean {
  return buttons % 2 === 1;
}

function safelyChangePointerCapture(
  element: HTMLElement,
  pointerId: number,
  method: 'setPointerCapture' | 'releasePointerCapture',
): void {
  const pointerCaptureMethod = element[method];
  if (typeof pointerCaptureMethod !== 'function') {
    return;
  }

  try {
    pointerCaptureMethod.call(element, pointerId);
  } catch (err) {
    if (err && typeof err === 'object' && 'name' in err && err.name === 'NotFoundError') {
      return;
    }
    throw err;
  }
}

export function createSwipeDismiss(options: CreateSwipeDismissOptions): CreateSwipeDismissReturn {
  const ignoreSelector = DEFAULT_IGNORE_SELECTOR;

  function getSwipeThresholdDefault(): number {
    const swipeThresholdProp = options.swipeThreshold;
    return Math.max(
      0,
      typeof swipeThresholdProp === 'number' ? swipeThresholdProp : DEFAULT_SWIPE_THRESHOLD,
    );
  }

  let currentSwipeDirection = $state<SwipeDirection | undefined>(undefined);
  let isSwiping = $state(false);
  let dragDismissed = $state(false);

  let dragStartPos = { x: 0, y: 0 };
  let dragOffset = { x: 0, y: 0 };
  let lastMovePos: { x: number; y: number } | null = null;
  let initialTransform = { x: 0, y: 0, scale: 1 };
  let intendedSwipeDirection: SwipeDirection | undefined = undefined;
  let maxSwipeDisplacement = 0;
  let cancelledSwipe = false;
  let swipeCancelBaseline = { x: 0, y: 0 };
  let isFirstPointerMove = false;
  let pendingSwipe = false;
  let pendingSwipeStartPos: { x: number; y: number } | null = null;
  let swipeFromScrollable = false;
  let sawPrimaryButtonsOnMove = false;
  let elementSize = { width: 0, height: 0 };
  let swipeProgress = 0;
  let swipeThreshold = getSwipeThresholdDefault();
  let swipeThresholdFunction:
    | ((details: { element: HTMLElement; direction: SwipeDirection }) => number)
    | null = null;
  let swipeStartTime: number | null = null;
  let lastDragSample: { x: number; y: number; time: number } | null = null;
  let hasStationarySample = false;
  let lastDragVelocity = { x: 0, y: 0 };
  let lastProgressDetails: SwipeDismissProgressDetails | null = null;
  let isSwipingRef = false;
  let dragStyleSnapshot: [string, string] | null = null;

  function getDirectionsInfo() {
    const dirs = options.directions();
    const primaryDirection = dirs.length === 1 ? dirs[0] : undefined;
    const allowLeft = dirs.includes('left');
    const allowRight = dirs.includes('right');
    const allowUp = dirs.includes('up');
    const allowDown = dirs.includes('down');
    const hasHorizontal = allowLeft || allowRight;
    const hasVertical = allowUp || allowDown;
    const scrollAxis: ScrollAxis = hasHorizontal ? 'horizontal' : 'vertical';
    return {
      dirs,
      primaryDirection,
      allowLeft,
      allowRight,
      allowUp,
      allowDown,
      hasHorizontal,
      hasVertical,
      scrollAxis,
    };
  }

  function setSwiping(nextSwiping: boolean): void {
    if (isSwipingRef === nextSwiping) {
      return;
    }

    isSwipingRef = nextSwiping;
    isSwiping = nextSwiping;
    options.onSwipingChange?.(nextSwiping);
  }

  function resolveSwipeThreshold(direction: SwipeDirection | undefined): void {
    if (!direction) {
      return;
    }

    const element = options.getElement();
    if (!element || !swipeThresholdFunction) {
      return;
    }

    const value = swipeThresholdFunction({ element, direction });
    swipeThreshold = Math.max(0, value);
  }

  function updateSwipeProgress(progress: number, details?: SwipeDismissProgressDetails): void {
    const nextProgress = Number.isFinite(progress) ? clamp(progress, 0, 1) : 0;
    const progressChanged = nextProgress !== swipeProgress;
    let detailsChanged = false;

    if (details) {
      const lastDetails = lastProgressDetails;
      detailsChanged =
        !lastDetails ||
        lastDetails.deltaX !== details.deltaX ||
        lastDetails.deltaY !== details.deltaY ||
        lastDetails.direction !== details.direction;
    }

    if (!progressChanged && !detailsChanged) {
      return;
    }

    swipeProgress = nextProgress;
    if (details) {
      lastProgressDetails = details;
    } else if (progressChanged) {
      lastProgressDetails = null;
    }
    options.onProgress?.(nextProgress, details);
  }

  function syncDragStyles(swiping: boolean): void {
    const element = options.getElement();
    if (!(options.trackDrag ?? true) || !element) {
      if (!swiping) {
        dragStyleSnapshot = null;
      }
      return;
    }

    const style = element.style;
    if (swiping) {
      if (!dragStyleSnapshot) {
        dragStyleSnapshot = [style.transition, style.transform];
      }

      style.transition = 'none';
    } else if (dragStyleSnapshot) {
      [style.transition, style.transform] = dragStyleSnapshot;
      dragStyleSnapshot = null;
    }

    const deltaX = dragOffset.x - initialTransform.x;
    const deltaY = dragOffset.y - initialTransform.y;

    if (swiping) {
      style.transform = getDragTransform(dragOffset, initialTransform.scale);
    }

    style.setProperty(options.movementCssVars.x, `${deltaX}px`);
    style.setProperty(options.movementCssVars.y, `${deltaY}px`);
  }

  function recordDragSample(offset: { x: number; y: number }, timeStamp: number | null): void {
    if (timeStamp === null) {
      return;
    }

    const lastSample = lastDragSample;
    if (lastSample && timeStamp > lastSample.time) {
      const stationary =
        Math.abs(offset.x - lastSample.x) < MIN_VELOCITY_SAMPLE_DISTANCE &&
        Math.abs(offset.y - lastSample.y) < MIN_VELOCITY_SAMPLE_DISTANCE;
      const skipSample = stationary && !hasStationarySample;
      hasStationarySample = stationary;
      if (skipSample) {
        return;
      }

      const durationMs = Math.max(timeStamp - lastSample.time, MIN_RELEASE_VELOCITY_DURATION_MS);
      lastDragVelocity = {
        x: (offset.x - lastSample.x) / durationMs,
        y: (offset.y - lastSample.y) / durationMs,
      };
    }

    lastDragSample = { x: offset.x, y: offset.y, time: timeStamp };
  }

  function reset(): void {
    currentSwipeDirection = undefined;
    setSwiping(false);
    dragDismissed = false;
    updateSwipeProgress(0);

    swipeThreshold = getSwipeThresholdDefault();
    swipeThresholdFunction = null;
    dragStartPos = { x: 0, y: 0 };
    dragOffset = { x: 0, y: 0 };
    initialTransform = { x: 0, y: 0, scale: 1 };
    intendedSwipeDirection = undefined;
    maxSwipeDisplacement = 0;
    cancelledSwipe = false;
    swipeCancelBaseline = { x: 0, y: 0 };
    isFirstPointerMove = false;
    lastMovePos = null;
    pendingSwipe = false;
    pendingSwipeStartPos = null;
    swipeFromScrollable = false;
    sawPrimaryButtonsOnMove = false;
    elementSize = { width: 0, height: 0 };
    swipeStartTime = null;
    lastDragSample = null;
    hasStationarySample = false;
    lastDragVelocity = { x: 0, y: 0 };
    lastProgressDetails = null;
    syncDragStyles(false);
  }

  function getPrimaryPointerPosition(
    event: PointerEvent | TouchEvent,
  ): { x: number; y: number } | null {
    if ('touches' in event) {
      const touch = event.touches[0];
      return touch ? { x: touch.clientX, y: touch.clientY } : null;
    }

    return { x: event.clientX, y: event.clientY };
  }

  function isTouchLikeEvent(event: PointerEvent | TouchEvent): boolean {
    if ('touches' in event) {
      return true;
    }
    return event.pointerType === 'touch';
  }

  function getTargetAtPoint(
    position: { x: number; y: number },
    nativeEvent: Event,
  ): HTMLElement | null {
    const root = options.getElement()?.getRootNode();
    const elementAtPoint = getElementAtPoint(root, position.x, position.y);
    const target = elementAtPoint ?? getTarget(nativeEvent);
    return target as HTMLElement | null;
  }

  function findGestureScrollableTouchTarget(
    target: EventTarget | null,
    root: HTMLElement,
  ): HTMLElement | null {
    const { scrollAxis } = getDirectionsInfo();
    const scrollTarget = findScrollableTouchTarget(target, root, scrollAxis);
    const doc = ownerDocument(scrollTarget);
    return scrollTarget === doc.body || scrollTarget === doc.documentElement ? null : scrollTarget;
  }

  function startSwipeAtPosition(
    event: PointerEvent | TouchEvent,
    position: { x: number; y: number },
    startOptions?: {
      ignoreScrollableTarget?: boolean | undefined;
      ignoreScrollableAncestors?: boolean | undefined;
    },
  ): boolean {
    const { primaryDirection, scrollAxis } = getDirectionsInfo();
    swipeFromScrollable = false;
    const touchLike = isTouchLikeEvent(event);
    const target = getTargetAtPoint(position, event);

    const element = options.getElement();
    const doc = ownerDocument(element);
    const body = doc.body;

    const scrollableTarget =
      touchLike && body ? findGestureScrollableTouchTarget(target, body) : null;
    const ignoreScrollableTarget = startOptions?.ignoreScrollableTarget ?? false;
    if (scrollableTarget && !ignoreScrollableTarget) {
      return false;
    }
    swipeFromScrollable = Boolean(scrollableTarget && ignoreScrollableTarget);

    const isInteractive = closest(target, ignoreSelector);
    if (isInteractive && (!touchLike || (options.ignoreSelectorWhenTouch ?? true))) {
      return false;
    }

    if ((options.ignoreScrollableAncestors ?? false) && element && target) {
      const ignoreAncestors = startOptions?.ignoreScrollableAncestors ?? false;
      if (!ignoreAncestors && findScrollableAncestor(target, element, scrollAxis) != null) {
        return false;
      }
    }

    cancelledSwipe = false;
    intendedSwipeDirection = undefined;
    maxSwipeDisplacement = 0;

    dragStartPos = position;
    swipeStartTime = getValidTimeStamp(event.timeStamp);
    lastDragSample = null;
    hasStationarySample = false;
    lastDragVelocity = { x: 0, y: 0 };
    swipeCancelBaseline = position;
    lastMovePos = position;
    const currentSwipeThresholdProp = options.swipeThreshold;
    swipeThreshold = Math.max(
      0,
      typeof currentSwipeThresholdProp === 'number'
        ? currentSwipeThresholdProp
        : DEFAULT_SWIPE_THRESHOLD,
    );
    swipeThresholdFunction =
      typeof currentSwipeThresholdProp === 'function' ? currentSwipeThresholdProp : null;

    if (element) {
      elementSize = { width: element.offsetWidth, height: element.offsetHeight };
      resolveSwipeThreshold(primaryDirection);
      const transform = getElementTransform(element);

      initialTransform = transform;
      dragOffset = { x: transform.x, y: transform.y };
      recordDragSample({ x: transform.x, y: transform.y }, swipeStartTime);

      if (!('touches' in event)) {
        safelyChangePointerCapture(element, event.pointerId, 'setPointerCapture');
      }
    }

    options.onSwipeStart?.(event);

    setSwiping(true);
    isFirstPointerMove = true;
    updateSwipeProgress(0);
    syncDragStyles(true);

    return true;
  }

  function clearPendingSwipeStartState(): void {
    pendingSwipe = false;
    pendingSwipeStartPos = null;
  }

  function resetPendingSwipeState(): void {
    clearPendingSwipeStartState();
    swipeFromScrollable = false;
    lastMovePos = null;
  }

  function cancelSwipeInteraction(event: PointerEvent): void {
    resetPendingSwipeState();

    if (!isSwipingRef) {
      return;
    }

    setSwiping(false);

    dragOffset = { x: initialTransform.x, y: initialTransform.y };
    currentSwipeDirection = undefined;
    sawPrimaryButtonsOnMove = false;
    syncDragStyles(false);

    const element = options.getElement();
    if (element) {
      safelyChangePointerCapture(element, event.pointerId, 'releasePointerCapture');
    }

    updateSwipeProgress(0, {
      deltaX: 0,
      deltaY: 0,
      direction: undefined,
    });

    options.onCancel?.(event);
  }

  function applyDirectionalDamping(deltaX: number, deltaY: number): { x: number; y: number } {
    const { hasHorizontal, hasVertical, allowLeft, allowRight, allowUp, allowDown } =
      getDirectionsInfo();
    const exponent = (value: number) => Math.sign(value) * Math.abs(value) ** 0.5;
    const dampAxis = (delta: number, allowNegative: boolean, allowPositive: boolean) => {
      if ((!allowNegative && delta < 0) || (!allowPositive && delta > 0)) {
        return exponent(delta);
      }
      return delta;
    };

    const newDeltaX = hasHorizontal ? dampAxis(deltaX, allowLeft, allowRight) : exponent(deltaX);
    const newDeltaY = hasVertical ? dampAxis(deltaY, allowUp, allowDown) : exponent(deltaY);

    return { x: newDeltaX, y: newDeltaY };
  }

  function canSwipeFromScrollEdgeOnPendingMove(
    scrollTarget: HTMLElement,
    deltaX: number,
    deltaY: number,
  ): boolean | null {
    const { hasVertical, hasHorizontal, allowDown, allowUp, allowRight, allowLeft } =
      getDirectionsInfo();
    const canSwipeOnAxis = (
      delta: number,
      scrollOffset: number,
      maxScrollOffset: number,
      allowTowardStart: boolean,
      allowTowardEnd: boolean,
    ) =>
      (delta > 0 && scrollOffset <= 0 && allowTowardStart) ||
      (delta < 0 && scrollOffset >= Math.max(0, maxScrollOffset) && allowTowardEnd);

    if (hasVertical && deltaY !== 0) {
      return canSwipeOnAxis(
        deltaY,
        scrollTarget.scrollTop,
        scrollTarget.scrollHeight - scrollTarget.clientHeight,
        allowDown,
        allowUp,
      );
    }

    if (hasHorizontal && deltaX !== 0) {
      return canSwipeOnAxis(
        deltaX,
        scrollTarget.scrollLeft,
        scrollTarget.scrollWidth - scrollTarget.clientWidth,
        allowRight,
        allowLeft,
      );
    }

    return null;
  }

  function handleStart(event: PointerEvent | TouchEvent): void {
    if (!options.enabled()) {
      return;
    }

    if (event.defaultPrevented) {
      return;
    }

    if (!('touches' in event) && event.button !== 0) {
      return;
    }

    const startPos = getPrimaryPointerPosition(event);
    if (!startPos) {
      return;
    }

    const { primaryDirection } = getDirectionsInfo();
    pendingSwipe = true;
    pendingSwipeStartPos = startPos;
    swipeFromScrollable = false;
    sawPrimaryButtonsOnMove = !('touches' in event);

    const allowedToStart = options.canStart
      ? options.canStart(startPos, {
          nativeEvent: event,
          direction: primaryDirection,
        })
      : true;
    if (!allowedToStart) {
      return;
    }

    if (startSwipeAtPosition(event, startPos)) {
      clearPendingSwipeStartState();
    }
  }

  function handleMoveCore(
    event: PointerEvent | TouchEvent,
    boundaryElement: HTMLElement | null,
    position: { x: number; y: number },
    movement: { x: number; y: number },
  ): void {
    if (!options.enabled() || !isSwipingRef) {
      return;
    }

    const target = getTarget(event) as HTMLElement | null;
    if (isTouchLikeEvent(event) && !swipeFromScrollable && boundaryElement) {
      if (findGestureScrollableTouchTarget(target, boundaryElement)) {
        return;
      }
    }

    if (!('touches' in event)) {
      event.preventDefault();
    }

    if (isFirstPointerMove) {
      isFirstPointerMove = false;
      if (options.trackDrag ?? true) {
        dragStartPos = position;
        const moveTime = getValidTimeStamp(event.timeStamp);
        if (moveTime !== null) {
          swipeStartTime = moveTime;
        }
        lastDragSample = null;
        hasStationarySample = false;
      }
    }

    const clientX = position.x;
    const clientY = position.y;
    const movementX = movement.x;
    const movementY = movement.y;

    if (
      (movementY < 0 && clientY > swipeCancelBaseline.y) ||
      (movementY > 0 && clientY < swipeCancelBaseline.y)
    ) {
      swipeCancelBaseline = { x: swipeCancelBaseline.x, y: clientY };
    }

    if (
      (movementX < 0 && clientX > swipeCancelBaseline.x) ||
      (movementX > 0 && clientX < swipeCancelBaseline.x)
    ) {
      swipeCancelBaseline = { x: clientX, y: swipeCancelBaseline.y };
    }

    const deltaX = clientX - dragStartPos.x;
    const deltaY = clientY - dragStartPos.y;
    const cancelDeltaY = clientY - swipeCancelBaseline.y;
    const cancelDeltaX = clientX - swipeCancelBaseline.x;

    const {
      primaryDirection,
      allowLeft,
      allowRight,
      allowUp,
      allowDown,
      hasHorizontal,
      hasVertical,
    } = getDirectionsInfo();

    let candidate: SwipeDirection | undefined;
    if (!intendedSwipeDirection) {
      if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        candidate = deltaX > 0 ? 'right' : 'left';
      } else {
        candidate = deltaY > 0 ? 'down' : 'up';
      }

      if (candidate) {
        const isAllowed =
          (candidate === 'left' && allowLeft) ||
          (candidate === 'right' && allowRight) ||
          (candidate === 'up' && allowUp) ||
          (candidate === 'down' && allowDown);
        if (isAllowed) {
          intendedSwipeDirection = candidate;
          maxSwipeDisplacement = getDisplacement(candidate, deltaX, deltaY);
          currentSwipeDirection = candidate;
          resolveSwipeThreshold(candidate);
        }
      }
    } else {
      const direction = intendedSwipeDirection;
      const currentDisplacement = getDisplacement(direction, cancelDeltaX, cancelDeltaY);
      if (currentDisplacement > swipeThreshold) {
        cancelledSwipe = false;
        currentSwipeDirection = direction;
      } else if (
        !(allowLeft && allowRight) &&
        !(allowUp && allowDown) &&
        maxSwipeDisplacement - currentDisplacement >= REVERSE_CANCEL_THRESHOLD
      ) {
        cancelledSwipe = true;
      }
    }

    const dampedDelta = applyDirectionalDamping(deltaX, deltaY);
    let newOffsetX = initialTransform.x;
    let newOffsetY = initialTransform.y;

    if (hasHorizontal) {
      newOffsetX += dampedDelta.x;
    }
    if (hasVertical) {
      newOffsetY += dampedDelta.y;
    }

    const previousOffset = dragOffset;
    const offsetChanged = newOffsetX !== previousOffset.x || newOffsetY !== previousOffset.y;

    dragOffset = { x: newOffsetX, y: newOffsetY };
    if (offsetChanged) {
      syncDragStyles(true);
    }
    recordDragSample({ x: newOffsetX, y: newOffsetY }, getValidTimeStamp(event.timeStamp));

    const dragDeltaX = newOffsetX - initialTransform.x;
    const dragDeltaY = newOffsetY - initialTransform.y;
    const progressDetails: SwipeDismissProgressDetails = {
      deltaX: dragDeltaX,
      deltaY: dragDeltaY,
      direction: intendedSwipeDirection,
    };

    let progress = 0;
    const progressDirection = primaryDirection ?? intendedSwipeDirection;
    if (progressDirection) {
      const size =
        progressDirection === 'left' || progressDirection === 'right'
          ? elementSize.width
          : elementSize.height;
      const scale = initialTransform.scale || 1;
      const progressDisplacement = getDisplacement(progressDirection, dragDeltaX, dragDeltaY);
      if (size > 0 && scale > 0 && progressDisplacement > 0) {
        progress = progressDisplacement / (size * scale);
      }
    }

    updateSwipeProgress(progress, progressDetails);
  }

  function handleEnd(event: PointerEvent | TouchEvent): void {
    if (!options.enabled()) {
      return;
    }

    const releaseDeltaX = dragOffset.x - initialTransform.x;
    const releaseDeltaY = dragOffset.y - initialTransform.y;
    const progressDetails: SwipeDismissProgressDetails = {
      deltaX: releaseDeltaX,
      deltaY: releaseDeltaY,
      direction: intendedSwipeDirection,
    };

    if (!isSwipingRef) {
      resetPendingSwipeState();
      updateSwipeProgress(0, progressDetails);
      return;
    }

    setSwiping(false);
    resetPendingSwipeState();
    sawPrimaryButtonsOnMove = false;

    const element = options.getElement();
    if (element && !('touches' in event)) {
      safelyChangePointerCapture(element, event.pointerId, 'releasePointerCapture');
    }

    const deltaX = releaseDeltaX;
    const deltaY = releaseDeltaY;
    const startTime = swipeStartTime;
    const endTime = getValidTimeStamp(event.timeStamp);
    const durationMs =
      startTime !== null && endTime !== null && endTime > startTime ? endTime - startTime : 0;
    const velocityDurationMs = durationMs > 0 ? Math.max(durationMs, MIN_VELOCITY_DURATION_MS) : 0;
    const velocityX = velocityDurationMs > 0 ? deltaX / velocityDurationMs : 0;
    const velocityY = velocityDurationMs > 0 ? deltaY / velocityDurationMs : 0;
    let releaseVelocityX = lastDragVelocity.x;
    let releaseVelocityY = lastDragVelocity.y;
    const lastSample = lastDragSample;
    if (lastSample && endTime !== null && endTime >= lastSample.time) {
      const ageMs = endTime - lastSample.time;
      if (ageMs <= MAX_RELEASE_VELOCITY_AGE_MS) {
        const sampleDurationMs = Math.max(ageMs, MIN_RELEASE_VELOCITY_DURATION_MS);
        const deltaFromLastSampleX = dragOffset.x - lastSample.x;
        const deltaFromLastSampleY = dragOffset.y - lastSample.y;
        const sampleVelocityX = deltaFromLastSampleX / sampleDurationMs;
        const sampleVelocityY = deltaFromLastSampleY / sampleDurationMs;
        if (Math.abs(deltaFromLastSampleX) >= MIN_VELOCITY_SAMPLE_DISTANCE) {
          releaseVelocityX = sampleVelocityX;
        }
        if (Math.abs(deltaFromLastSampleY) >= MIN_VELOCITY_SAMPLE_DISTANCE) {
          releaseVelocityY = sampleVelocityY;
        }
      } else {
        releaseVelocityX = 0;
        releaseVelocityY = 0;
      }
    }

    const releaseDecision = options.onRelease?.({
      event,
      direction: intendedSwipeDirection,
      deltaX,
      deltaY,
      velocityX,
      velocityY,
      releaseVelocityX,
      releaseVelocityY,
    });
    const hasReleaseDecision = typeof releaseDecision === 'boolean';

    if (cancelledSwipe && !hasReleaseDecision) {
      dragOffset = { x: initialTransform.x, y: initialTransform.y };
      currentSwipeDirection = undefined;
      syncDragStyles(false);
      updateSwipeProgress(0, progressDetails);
      return;
    }

    const { dirs, primaryDirection } = getDirectionsInfo();
    let shouldClose = false;
    let dismissDirection: SwipeDirection | undefined;

    if (hasReleaseDecision) {
      shouldClose = releaseDecision;
      dismissDirection = intendedSwipeDirection ?? primaryDirection;
    } else {
      for (const direction of dirs) {
        if (getDisplacement(direction, deltaX, deltaY) > swipeThreshold) {
          shouldClose = true;
          dismissDirection = direction;
          break;
        }
      }
    }

    if (shouldClose && dismissDirection) {
      currentSwipeDirection = dismissDirection;
      dragDismissed = true;
      syncDragStyles(false);
      options.onDismiss?.(event, { direction: dismissDirection });
    } else {
      dragOffset = { x: initialTransform.x, y: initialTransform.y };
      currentSwipeDirection = undefined;
      syncDragStyles(false);
      updateSwipeProgress(0, progressDetails);
    }
  }

  function handleMoveInternal(
    event: PointerEvent | TouchEvent,
    boundaryElement: HTMLElement | null,
  ): void {
    const currentPos = getPrimaryPointerPosition(event);
    if (!currentPos) {
      return;
    }

    let endAfterMove = false;

    if (!('touches' in event)) {
      const hasPrimaryButton = hasPrimaryMouseButton(event.buttons);
      if (hasPrimaryButton) {
        sawPrimaryButtonsOnMove = true;
      }

      if (event.buttons !== 0 && !hasPrimaryButton) {
        cancelSwipeInteraction(event);
        return;
      }

      if (event.buttons === 0 && sawPrimaryButtonsOnMove) {
        if (!isSwipingRef) {
          handleEnd(event);
          return;
        }
        endAfterMove = true;
      }
    }

    if (!isSwipingRef && pendingSwipe) {
      if (!isTouchLikeEvent(event) && event.defaultPrevented) {
        resetPendingSwipeState();
        return;
      }

      const { primaryDirection } = getDirectionsInfo();
      const allowedToStart = options.canStart
        ? options.canStart(currentPos, {
            nativeEvent: event,
            direction: primaryDirection,
          })
        : true;

      if (allowedToStart) {
        const pendingStartPos = pendingSwipeStartPos;
        let ignoreScrollableOnStart = false;
        if (isTouchLikeEvent(event)) {
          const element = options.getElement();
          if (pendingStartPos && element) {
            const target = getTargetAtPoint(currentPos, event);
            const doc = ownerDocument(element);
            const body = doc.body;
            const scrollTarget = body ? findGestureScrollableTouchTarget(target, body) : null;

            if (
              scrollTarget &&
              (contains(element, scrollTarget) || contains(scrollTarget, element))
            ) {
              const deltaX = currentPos.x - pendingStartPos.x;
              const deltaY = currentPos.y - pendingStartPos.y;
              const canSwipeFromEdge = canSwipeFromScrollEdgeOnPendingMove(
                scrollTarget,
                deltaX,
                deltaY,
              );

              if (canSwipeFromEdge === false) {
                return;
              }

              if (canSwipeFromEdge === true) {
                ignoreScrollableOnStart = true;
              }
            }
          }
        }

        const started = startSwipeAtPosition(event, currentPos, {
          ignoreScrollableTarget: ignoreScrollableOnStart,
          ignoreScrollableAncestors: ignoreScrollableOnStart,
        });
        if (started) {
          if (pendingStartPos && ignoreScrollableOnStart) {
            clearPendingSwipeStartState();
            dragStartPos = pendingStartPos;
            swipeCancelBaseline = pendingStartPos;
            lastMovePos = pendingStartPos;
            isFirstPointerMove = false;
          } else {
            clearPendingSwipeStartState();
            swipeFromScrollable = false;
          }
        }
      }
    }

    const previousPos = lastMovePos;
    const movement =
      previousPos === null
        ? { x: 0, y: 0 }
        : { x: currentPos.x - previousPos.x, y: currentPos.y - previousPos.y };

    lastMovePos = currentPos;
    handleMoveCore(event, boundaryElement, currentPos, movement);

    if (endAfterMove && !('touches' in event)) {
      handleEnd(event);
    }
  }

  function handleMove(event: PointerEvent | TouchEvent): void {
    handleMoveInternal(event, event.currentTarget as HTMLElement | null);
  }

  function moveNative(nativeEvent: TouchEvent, currentTarget: HTMLElement): void {
    handleMoveInternal(nativeEvent, currentTarget);
  }

  function getDragStyles(): Record<string, string | undefined> {
    const swiping = isSwipingRef;
    const deltaX = dragOffset.x - initialTransform.x;
    const deltaY = dragOffset.y - initialTransform.y;

    if (!swiping && deltaX === 0 && deltaY === 0 && !dragDismissed) {
      return {
        [options.movementCssVars.x]: '0px',
        [options.movementCssVars.y]: '0px',
      };
    }

    return {
      transition: swiping ? 'none' : undefined,
      transform: swiping ? getDragTransform(dragOffset, initialTransform.scale) : undefined,
      [options.movementCssVars.x]: `${deltaX}px`,
      [options.movementCssVars.y]: `${deltaY}px`,
    };
  }

  function getPointerProps() {
    if (!options.enabled()) {
      return {};
    }

    return {
      onpointerdown: handleStart as (event: PointerEvent) => void,
      onpointermove: handleMove as (event: PointerEvent) => void,
      onpointerup: handleEnd as (event: PointerEvent) => void,
      onpointercancel: handleEnd as (event: PointerEvent) => void,
    };
  }

  function getTouchProps() {
    if (!options.enabled()) {
      return {};
    }

    return {
      ontouchstart: handleStart as (event: TouchEvent) => void,
      ontouchmove: handleMove as (event: TouchEvent) => void,
      ontouchend: handleEnd as (event: TouchEvent) => void,
      ontouchcancel: handleEnd as (event: TouchEvent) => void,
    };
  }

  return {
    get swiping() {
      return isSwiping;
    },
    get swipeDirection() {
      return currentSwipeDirection;
    },
    get dragDismissed() {
      return dragDismissed;
    },
    getPointerProps,
    getTouchProps,
    moveNative,
    getDragStyles,
    reset,
  };
}
