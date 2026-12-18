import { clamp } from '../../utils/clamp.js';
import { ownerDocument, ownerWindow } from '../../utils/owner.js';
import { getMaxScrollOffset, SCROLL_EDGE_TOLERANCE_PX } from '../../utils/scrollEdges.js';
import { closest, getTarget } from '../../floating/index.js';
import { BASE_UI_SWIPE_IGNORE_ATTRIBUTE } from './constants.js';
import { findScrollableAncestor, type ScrollAxis } from './scrollable.js';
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
    number | ((details: { element: HTMLElement; direction: SwipeDirection }) => number) | undefined;
  canStart?:
    | ((position: { x: number; y: number }, details: CreateSwipeDismissDetails) => boolean)
    | undefined;
  ignoreScrollableAncestors?: boolean | undefined;
  ignoreSelectorWhenTouch?: boolean | undefined;
  trackDrag?: boolean | undefined;
  /**
   * The directions a touch swipe may take over from a scroll container once it reaches the
   * matching scroll edge. Other directions leave touches over scroll containers to native
   * scrolling.
   * @default directions
   */
  scrollEdgeDirections?: (() => SwipeDirection[]) | undefined;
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
      }) => SwipeDirection | false | undefined)
    | undefined;
  onDismiss?:
    | ((event: PointerEvent | TouchEvent, details: { direction: SwipeDirection }) => void)
    | undefined;
}

export interface CreateSwipeDismissReturn {
  readonly swiping: boolean;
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
// Under one frame at 240 Hz, so it only damps near-simultaneous samples.
const MIN_RELEASE_VELOCITY_DURATION_MS = 4;
const MAX_RELEASE_VELOCITY_AGE_MS = 80;
const MIN_VELOCITY_SAMPLE_DISTANCE = 1;
const DEFAULT_IGNORE_SELECTOR = 'button,a,input,select,textarea,label,[role="button"]';
const AXIS_LOCK_SLOP = 6;
const AXIS_LOCK_BIAS = 2;

export const AXIS_SWIPE_IGNORE_SELECTORS: Record<ScrollAxis, string> = {
  horizontal: `[${BASE_UI_SWIPE_IGNORE_ATTRIBUTE}="x"]`,
  vertical: `[${BASE_UI_SWIPE_IGNORE_ATTRIBUTE}="y"]`,
};

// Which axis won a touch that started over a cross-axis gesture target.
type TouchAxisOwner = 'pending' | 'swipe' | 'native';

/**
 * Per-gesture record of whether the swipe or native scrolling owns a touch. A press over a scroll
 * container waits for its scroll edge, and a press over a cross-axis gesture target waits until the
 * swipe axis wins.
 */
interface TouchGesture {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  scrollTarget: HTMLElement | null;
  // `swipe` from the start when there is no cross-axis gesture target.
  axisOwner: TouchAxisOwner;
  // Whether the swipe has taken over from the scroll container's edge.
  allowSwipe: boolean;
}

export function getDisplacement(direction: SwipeDirection, deltaX: number, deltaY: number): number {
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

export function applyDirectionalDamping(
  deltaX: number,
  deltaY: number,
  directions: readonly SwipeDirection[],
): { x: number; y: number } {
  const dampAxis = (delta: number, negative: SwipeDirection, positive: SwipeDirection) =>
    (delta < 0 && !directions.includes(negative)) || (delta > 0 && !directions.includes(positive))
      ? Math.sign(delta) * Math.abs(delta) ** 0.5
      : delta;

  return {
    x: dampAxis(deltaX, 'left', 'right'),
    y: dampAxis(deltaY, 'up', 'down'),
  };
}

export function updateSwipeCancelBaseline(
  baseline: { x: number; y: number },
  position: { x: number; y: number },
  movement: { x: number; y: number },
): { x: number; y: number } {
  const clampAxis = (pos: number, base: number, move: number) =>
    (move < 0 && pos > base) || (move > 0 && pos < base) ? pos : base;

  return {
    x: clampAxis(position.x, baseline.x, movement.x),
    y: clampAxis(position.y, baseline.y, movement.y),
  };
}

export function shouldCancelReverseSwipe(
  directions: readonly SwipeDirection[],
  maxDisplacement: number,
  currentDisplacement: number,
): boolean {
  return (
    !(directions.includes('left') && directions.includes('right')) &&
    !(directions.includes('up') && directions.includes('down')) &&
    maxDisplacement - currentDisplacement >= REVERSE_CANCEL_THRESHOLD
  );
}

export function getDismissDirection(
  directions: readonly SwipeDirection[],
  deltaX: number,
  deltaY: number,
  threshold: number,
): SwipeDirection | undefined {
  return directions.find((direction) => getDisplacement(direction, deltaX, deltaY) > threshold);
}

function getValidTimeStamp(timeStamp: number): number | null {
  return Number.isFinite(timeStamp) && timeStamp > 0 ? timeStamp : null;
}

function getDragTransform(dragOffset: { x: number; y: number }, scale: number): string {
  return `translate3d(${dragOffset.x}px,${dragOffset.y}px,0) scale(${scale})`;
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

function getMaxScroll(scrollTarget: HTMLElement, axis: ScrollAxis): number {
  return axis === 'vertical'
    ? getMaxScrollOffset(scrollTarget.scrollHeight, scrollTarget.clientHeight)
    : getMaxScrollOffset(scrollTarget.scrollWidth, scrollTarget.clientWidth);
}

// A swipe toward `down`/`right` leaves a scroll container from its start edge, `up`/`left` from its
// end edge.
function isAtSwipeStartEdge(scrollTarget: HTMLElement, direction: SwipeDirection): boolean {
  if (direction === 'down' || direction === 'up') {
    return direction === 'down'
      ? scrollTarget.scrollTop <= 0
      : scrollTarget.scrollTop >= getMaxScroll(scrollTarget, 'vertical');
  }

  const { scrollLeft } = scrollTarget;
  const max = getMaxScroll(scrollTarget, 'horizontal');
  const style = ownerWindow(scrollTarget).getComputedStyle(scrollTarget);
  const reversed = style.flexDirection === 'row-reverse' && style.display.includes('flex');
  const originOnRight = (style.direction === 'rtl') !== reversed;
  const offset = originOnRight ? -scrollLeft : scrollLeft;
  // At fractional zoom, the far edge can fall just under 2px short of the rounded range.
  // Round up before allowing 1px of error, but never count the origin as the far edge.
  return direction === (originOnRight ? 'left' : 'right')
    ? offset <= 0
    : offset > 0 && max - Math.ceil(offset) <= SCROLL_EDGE_TOLERANCE_PX;
}

function canTouchGestureStartSwipe(gesture: TouchGesture | null): boolean {
  if (!gesture) {
    return true;
  }
  return gesture.scrollTarget ? gesture.allowSwipe : gesture.axisOwner === 'swipe';
}

/**
 * Attributes a touch over a cross-axis gesture target (a native scroll, or an element marked with
 * the cross-axis `data-base-ui-swipe-ignore` value) to the swipe axis or the cross axis.
 * Stays `pending` while neither axis has passed the slop.
 */
function attributeTouchAxis(
  gesture: TouchGesture,
  touch: Touch,
  isVerticalSwipeAxis: boolean,
  committedToNativeScroll: boolean,
): TouchAxisOwner {
  // Attribution happens once per gesture. Re-arbitrating after the swipe axis has won would let
  // the slop checks below fire mid-drag (the slop is measured from the touch origin, which is never
  // re-baselined), freezing the element and dropping `preventDefault()`.
  if (gesture.axisOwner !== 'pending') {
    return gesture.axisOwner;
  }

  // Claiming a gesture the browser has already committed to a native scroll would drag the element
  // alongside the scrolling content.
  if (committedToNativeScroll) {
    return 'native';
  }

  const deltaX = Math.abs(touch.clientX - gesture.startX);
  const deltaY = Math.abs(touch.clientY - gesture.startY);
  const swipeAxisDelta = isVerticalSwipeAxis ? deltaY : deltaX;
  const crossAxisDelta = isVerticalSwipeAxis ? deltaX : deltaY;

  if (crossAxisDelta >= AXIS_LOCK_SLOP && crossAxisDelta > swipeAxisDelta + AXIS_LOCK_BIAS) {
    return 'native';
  }

  // Until either axis passes the slop, the move is left alone: on iOS, `preventDefault()` on the
  // first cancelable touchmove cancels native scrolling for the entire gesture, which would lock a
  // cross-axis scroll that only passes the slop on a later move.
  return swipeAxisDelta >= AXIS_LOCK_SLOP ? 'swipe' : 'pending';
}

export function createSwipeDismiss(options: CreateSwipeDismissOptions): CreateSwipeDismissReturn {
  function getSwipeThresholdDefault(): number {
    const swipeThresholdProp = options.swipeThreshold;
    return Math.max(
      0,
      typeof swipeThresholdProp === 'number' ? swipeThresholdProp : DEFAULT_SWIPE_THRESHOLD,
    );
  }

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
  // Non-null while a press is waiting to activate the swipe on a later move.
  let pendingSwipeStartPos: { x: number; y: number } | null = null;
  let pendingSwipeStartTime: number | null = null;
  let touchGesture: TouchGesture | null = null;
  let sawPrimaryButtonsOnMove = false;
  let elementSize = { width: 0, height: 0 };
  let swipeProgress = 0;
  let swipeThreshold = getSwipeThresholdDefault();
  let swipeThresholdFunction:
    ((details: { element: HTMLElement; direction: SwipeDirection }) => number) | null = null;
  let swipeStartTime: number | null = null;
  let lastDragSample: { x: number; y: number; time: number } | null = null;
  let hasStationarySample = false;
  let lastDragVelocity = { x: 0, y: 0 };
  let lastProgressDetails: SwipeDismissProgressDetails | null = null;
  let isSwipingRef = false;
  let dragStyleSnapshot: [string, string] | null = null;

  function getDirectionsInfo() {
    const dirs = options.directions();
    const scrollEdgeDirs = options.scrollEdgeDirections ? options.scrollEdgeDirections() : dirs;
    const primaryDirection = dirs.length === 1 ? dirs[0] : undefined;
    const hasHorizontal = dirs.includes('left') || dirs.includes('right');
    const hasVertical = dirs.includes('up') || dirs.includes('down');
    // Consumers only pass directions on a single axis.
    const scrollAxis: ScrollAxis = hasHorizontal ? 'horizontal' : 'vertical';
    return {
      dirs,
      scrollEdgeDirs,
      primaryDirection,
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
      // Some Android devices emit one effectively stationary move immediately before release.
      // Keep the last moving sample and its timestamp. Repeated stationary moves still clear
      // the velocity, and a release after a hold still expires the last moving sample.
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
    pendingSwipeStartPos = null;
    pendingSwipeStartTime = null;
    touchGesture = null;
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
    return 'touches' in event || event.pointerType === 'touch';
  }

  function isAllowedToStart(
    position: { x: number; y: number },
    event: PointerEvent | TouchEvent,
  ): boolean {
    if (!options.canStart) {
      return true;
    }
    const { primaryDirection } = getDirectionsInfo();
    return options.canStart(position, {
      nativeEvent: event,
      direction: primaryDirection,
    });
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

  function startSwipeAtPosition(
    event: PointerEvent | TouchEvent,
    position: { x: number; y: number },
  ): boolean {
    const { primaryDirection, scrollAxis } = getDirectionsInfo();
    const touchLike = isTouchLikeEvent(event);
    const target = getTargetAtPoint(position, event);

    const isInteractiveElement = closest(target, DEFAULT_IGNORE_SELECTOR);
    if (isInteractiveElement && (!touchLike || (options.ignoreSelectorWhenTouch ?? true))) {
      return false;
    }

    const element = options.getElement();
    // Touch gestures over scroll containers are arbitrated by `touchGesture` instead.
    if (
      (options.ignoreScrollableAncestors ?? false) &&
      !touchLike &&
      element &&
      target &&
      findScrollableAncestor(target, element, scrollAxis) != null
    ) {
      return false;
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

  function resetPendingSwipeState(): void {
    pendingSwipeStartPos = null;
    touchGesture = null;
    lastMovePos = null;
  }

  function cancelSwipeInteraction(event: PointerEvent): void {
    resetPendingSwipeState();

    if (!isSwipingRef) {
      return;
    }

    setSwiping(false);

    dragOffset = { x: initialTransform.x, y: initialTransform.y };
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

  function createTouchGesture(
    event: PointerEvent | TouchEvent,
    position: { x: number; y: number },
  ): TouchGesture | null {
    if (!isTouchLikeEvent(event)) {
      return null;
    }

    const { scrollAxis } = getDirectionsInfo();
    const crossScrollAxis: ScrollAxis = scrollAxis === 'vertical' ? 'horizontal' : 'vertical';
    const pageRoot = ownerDocument(options.getElement()).documentElement;
    // Scroll containers are found from the element the touch landed on, which the browser scrolls,
    // rather than the element under the point. The search stops before `body`, so the page
    // scroller never gates the gesture: the swiped element is positioned relative to the viewport,
    // and a reset like `html, body { height: 100%; overflow: auto }` makes `body` a real scroll
    // container.
    const eventTarget = getTarget(event);
    const scrollTarget = findScrollableAncestor(eventTarget, pageRoot, scrollAxis);
    // `x`/`y` hand touch drags along that axis to the element, so a cross-axis value is
    // arbitrated like a native cross-axis scroller.
    const crossAxisIgnoreTarget = closest(
      getTargetAtPoint(position, event),
      AXIS_SWIPE_IGNORE_SELECTORS[crossScrollAxis],
    );
    const hasCrossAxisGestureTarget =
      findScrollableAncestor(eventTarget, pageRoot, crossScrollAxis) != null ||
      crossAxisIgnoreTarget != null;

    return {
      startX: position.x,
      startY: position.y,
      lastX: position.x,
      lastY: position.y,
      scrollTarget,
      axisOwner: hasCrossAxisGestureTarget ? 'pending' : 'swipe',
      allowSwipe: false,
    };
  }

  // Returns the gesture after a touchmove: which axis won it, and whether the swipe may take over
  // from the scroll container's edge.
  function arbitrateTouchGesture(
    gesture: TouchGesture,
    event: TouchEvent,
    touch: Touch,
    claimsNativeEvent: boolean,
  ): TouchGesture {
    const { scrollAxis, scrollEdgeDirs } = getDirectionsInfo();
    const isVertical = scrollAxis === 'vertical';
    // Only a listener that can cancel the move learns from `cancelable` that the browser has
    // already committed it to a native scroll. Passive listeners never cancel moves.
    const committedToNativeScroll = claimsNativeEvent && !event.cancelable;
    const axisOwner = attributeTouchAxis(gesture, touch, isVertical, committedToNativeScroll);
    const nextGesture: TouchGesture = {
      ...gesture,
      axisOwner,
      lastX: touch.clientX,
      lastY: touch.clientY,
    };
    const scrollTarget = gesture.scrollTarget;
    const swipeAxisDelta = isVertical
      ? touch.clientY - gesture.lastY
      : touch.clientX - gesture.lastX;
    const waitsForScrollEdge =
      axisOwner === 'swipe' && scrollTarget != null && swipeAxisDelta !== 0 && !gesture.allowSwipe;
    if (!waitsForScrollEdge) {
      return nextGesture;
    }

    const movement = isVertical ? { x: 0, y: swipeAxisDelta } : { x: swipeAxisDelta, y: 0 };
    const canSwipeFromScrollEdge = scrollEdgeDirs.some(
      (direction) =>
        getDisplacement(direction, movement.x, movement.y) > 0 &&
        isAtSwipeStartEdge(scrollTarget, direction),
    );
    // A move committed to a native scroll can't be taken over by the swipe.
    return { ...nextGesture, allowSwipe: !committedToNativeScroll && canSwipeFromScrollEdge };
  }

  // `none` blocks a move over a scroll container that can't scroll on the swipe axis, so the page
  // doesn't scroll instead.
  function getTouchMoveOwner(gesture: TouchGesture): 'swipe' | 'native' | 'none' {
    if (gesture.axisOwner !== 'swipe') {
      return 'native';
    }

    const scrollTarget = gesture.scrollTarget;
    if (!scrollTarget) {
      return 'swipe';
    }

    const { scrollAxis } = getDirectionsInfo();
    if (getMaxScroll(scrollTarget, scrollAxis) <= 0) {
      return 'none';
    }

    return gesture.allowSwipe ? 'swipe' : 'native';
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

    pendingSwipeStartPos = startPos;
    pendingSwipeStartTime = getValidTimeStamp(event.timeStamp);
    sawPrimaryButtonsOnMove = !('touches' in event);

    const gesture = createTouchGesture(event, startPos);
    touchGesture = gesture;

    if (
      canTouchGestureStartSwipe(gesture) &&
      isAllowedToStart(startPos, event) &&
      startSwipeAtPosition(event, startPos)
    ) {
      pendingSwipeStartPos = null;
    }
  }

  function handleMoveCore(
    event: PointerEvent | TouchEvent,
    position: { x: number; y: number },
    movement: { x: number; y: number },
  ): void {
    if (!options.enabled() || !isSwipingRef) {
      return;
    }

    if (!('touches' in event)) {
      // Prevent text selection on Safari
      event.preventDefault();
    }

    if (isFirstPointerMove) {
      isFirstPointerMove = false;
      // Reset the drag origin to the first move's position to absorb the gap between the press and
      // the first move event — notably on iOS touch, where the first `touchmove` arrives already
      // offset from the `touchstart` — which would otherwise make the dragged element jump. This
      // only matters when an element follows the pointer; when `trackDrag` is false (e.g. the
      // swipe-area, which only opens the drawer) keep the original press position so a quick flick
      // still registers: on a low-refresh-rate display the whole travel can land in this single
      // first move, and discarding it would drop the gesture.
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

    swipeCancelBaseline = updateSwipeCancelBaseline(swipeCancelBaseline, position, movement);

    const deltaX = position.x - dragStartPos.x;
    const deltaY = position.y - dragStartPos.y;
    const cancelDeltaY = position.y - swipeCancelBaseline.y;
    const cancelDeltaX = position.x - swipeCancelBaseline.x;

    const { dirs, primaryDirection, hasHorizontal, hasVertical } = getDirectionsInfo();

    if (!intendedSwipeDirection) {
      let candidate: SwipeDirection;
      if (Math.abs(deltaX) >= Math.abs(deltaY)) {
        candidate = deltaX > 0 ? 'right' : 'left';
      } else {
        candidate = deltaY > 0 ? 'down' : 'up';
      }
      if (dirs.includes(candidate)) {
        intendedSwipeDirection = candidate;
        maxSwipeDisplacement = getDisplacement(candidate, deltaX, deltaY);
        resolveSwipeThreshold(candidate);
      }
    } else {
      const direction = intendedSwipeDirection;
      const currentDisplacement = getDisplacement(direction, cancelDeltaX, cancelDeltaY);
      if (currentDisplacement > swipeThreshold) {
        cancelledSwipe = false;
      } else if (shouldCancelReverseSwipe(dirs, maxSwipeDisplacement, currentDisplacement)) {
        // Mark that a change-of-mind has occurred
        cancelledSwipe = true;
      }
    }

    const dampedDelta = applyDirectionalDamping(deltaX, deltaY, dirs);
    let newOffsetX = initialTransform.x;
    let newOffsetY = initialTransform.y;

    if (hasHorizontal) {
      newOffsetX += dampedDelta.x;
    }
    if (hasVertical) {
      newOffsetY += dampedDelta.y;
    }

    // Only rewrite drag styles when the drag offset actually changed. `syncDragStyles` writes the
    // raw (undamped) frozen transform and movement vars, relying on the consumer's `onProgress`
    // to overwrite them with damped styles — but `updateSwipeProgress` dedupes unchanged
    // deltas and skips `onProgress`. A move that doesn't change the offset (e.g. the cursor
    // pinned at a screen edge during an off-screen drag, jittering only on the ignored axis)
    // would otherwise reinstate the raw styles with no correction, jumping the element to the
    // undamped position.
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

    const deltaX = dragOffset.x - initialTransform.x;
    const deltaY = dragOffset.y - initialTransform.y;
    const progressDetails: SwipeDismissProgressDetails = {
      deltaX,
      deltaY,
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

    const { dirs } = getDirectionsInfo();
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
    let dismissDirection: SwipeDirection | undefined;
    if (releaseDecision !== undefined) {
      dismissDirection = releaseDecision === false ? undefined : releaseDecision;
    } else if (!cancelledSwipe) {
      dismissDirection = getDismissDirection(dirs, deltaX, deltaY, swipeThreshold);
    }

    if (dismissDirection) {
      dragDismissed = true;
      syncDragStyles(false);
      options.onDismiss?.(event, { direction: dismissDirection });
    } else {
      dragOffset = { x: initialTransform.x, y: initialTransform.y };
      syncDragStyles(false);
      updateSwipeProgress(0, progressDetails);
    }
  }

  function handleMove(event: PointerEvent | TouchEvent): void {
    const currentPos = getPrimaryPointerPosition(event);
    if (!currentPos) {
      return;
    }

    let endAfterMove = false;

    if (!('touches' in event)) {
      const hasPrimaryButton = event.buttons % 2 === 1;
      if (hasPrimaryButton) {
        sawPrimaryButtonsOnMove = true;
      }

      // Cancel the swipe if a non-primary button takes over the interaction.
      // This handles cases where a right-click interrupts dragging.
      if (event.buttons !== 0 && !hasPrimaryButton) {
        cancelSwipeInteraction(event);
        return;
      }

      // A `buttons: 0` pointermove means the primary button was already released, so the gesture is
      // over even if no pointerup reached us. On fast trackpad flicks this trailing move is
      // dispatched just before pointerup; treat it as the release (mirroring touchend) instead of
      // cancelling and snapping the element back.
      if (event.buttons === 0 && sawPrimaryButtonsOnMove) {
        if (!isSwipingRef) {
          // The gesture never activated — discard it.
          handleEnd(event);
          return;
        }
        // This release move can itself carry the threshold-crossing displacement (and the peak
        // release velocity), so let it flow through `handleMoveCore` below to update the drag
        // offset / velocity sample, then commit the release afterwards.
        endAfterMove = true;
      }
    }

    if (!isSwipingRef && pendingSwipeStartPos) {
      if (!isTouchLikeEvent(event) && event.defaultPrevented) {
        resetPendingSwipeState();
        return;
      }

      if (!canTouchGestureStartSwipe(touchGesture)) {
        return;
      }

      if (isAllowedToStart(currentPos, event)) {
        const savedStartPos = pendingSwipeStartPos;
        const trackDrag = options.trackDrag ?? true;
        // A swipe released by a scroll edge keeps the travel since the press so quick flicks
        // can dismiss. Without a dragged element there is nothing to jump, so a touch swipe that
        // starts on a move (for example after cross-axis attribution) keeps it too.
        const startFromPress =
          touchGesture != null && (touchGesture.scrollTarget != null || !trackDrag);

        if (startSwipeAtPosition(event, currentPos)) {
          pendingSwipeStartPos = null;
          // By default the swipe starts from the current in-bounds position without dropping
          // follow-up move displacement; this avoids jumps when entering from outside the
          // element while keeping swipe tracking responsive on the next move.
          if (savedStartPos && startFromPress) {
            // Preserve displacement between touchstart and the move that activates swipe from
            // a scroll-edge so quick flicks can dismiss.
            dragStartPos = savedStartPos;
            swipeCancelBaseline = savedStartPos;
            lastMovePos = savedStartPos;
            isFirstPointerMove = false;
            // Without a dragged element only the release velocity matters, so the travel since the
            // press also keeps its duration. A dragged element decides on average velocity, which a
            // pause before the flick would dilute.
            const pressTime = pendingSwipeStartTime;
            const startSample = lastDragSample;
            if (!trackDrag && pressTime !== null && startSample) {
              swipeStartTime = pressTime;
              lastDragSample = { ...startSample, time: pressTime };
            }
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
    handleMoveCore(event, currentPos, movement);

    if (endAfterMove && !('touches' in event)) {
      handleEnd(event);
    }
  }

  // `claimsNativeEvent` is set for moves from a consumer's non-passive capture-phase listener,
  // which can cancel the native scroll.
  function feedTouchMove(
    nativeEvent: TouchEvent,
    _currentTarget: HTMLElement | null,
    claimsNativeEvent: boolean,
  ): void {
    const gesture = touchGesture;
    const touch = nativeEvent.touches[0];
    if (!gesture || !touch) {
      return;
    }

    // Leave pinch zoom and text selection adjustments on iOS Safari to the browser.
    if (nativeEvent.touches.length === 2) {
      touchGesture = { ...gesture, lastX: touch.clientX, lastY: touch.clientY };
      return;
    }

    const nextGesture = arbitrateTouchGesture(gesture, nativeEvent, touch, claimsNativeEvent);
    touchGesture = nextGesture;
    const owner = getTouchMoveOwner(nextGesture);
    if (owner === 'native') {
      return;
    }

    if (claimsNativeEvent) {
      if (nativeEvent.cancelable) {
        nativeEvent.preventDefault();
      }
      // Claim the gesture before delegated touch handlers see it.
      nativeEvent.stopPropagation();
    }

    if (owner !== 'swipe') {
      return;
    }

    handleMove(nativeEvent);
  }

  function moveNative(nativeEvent: TouchEvent, currentTarget: HTMLElement): void {
    feedTouchMove(nativeEvent, currentTarget, true);
  }

  function handleTouchMove(event: TouchEvent): void {
    feedTouchMove(event, (event.currentTarget as HTMLElement | null) ?? null, false);
  }

  function getDragStyles(): Record<string, string | undefined> {
    // Read `isSwipingRef`, not the lagging `isSwiping` state, to match the imperative writer
    // `syncDragStyles`. Otherwise a render that commits before `setSwiping(true)` flushes strips
    // the transform it just wrote, flashing the popup to its resting position for a frame.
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
      // While swiping, freeze the element at its current visual transform so it doesn't snap to the
      // end position.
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
      ontouchmove: handleTouchMove,
      ontouchend: handleEnd as (event: TouchEvent) => void,
      ontouchcancel: handleEnd as (event: TouchEvent) => void,
    };
  }

  return {
    get swiping() {
      return isSwiping;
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
