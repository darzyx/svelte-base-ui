import { flushSync } from 'svelte';

export type TouchPoint = Pick<Touch, 'identifier' | 'clientX' | 'clientY'>;

function makeTouchObject(target: EventTarget, touch: TouchPoint): Touch {
  const touchTarget = target instanceof Node ? target : document.body;
  try {
    return new Touch({
      target: touchTarget,
      ...touch,
    });
  } catch {
    return {
      identifier: touch.identifier,
      target: touchTarget,
      clientX: touch.clientX,
      clientY: touch.clientY,
      screenX: touch.clientX,
      screenY: touch.clientY,
      pageX: touch.clientX,
      pageY: touch.clientY,
      radiusX: 0,
      radiusY: 0,
      rotationAngle: 0,
      force: 1,
    } as Touch;
  }
}

export function createTouches(touches: TouchPoint[]) {
  return {
    changedTouches: touches.map((touch) => makeTouchObject(document.body, touch)),
  };
}

export function makeRect(x: number, y: number, width: number, height: number): DOMRect {
  if (typeof DOMRect === 'function') {
    return new DOMRect(x, y, width, height);
  }
  return {
    x,
    y,
    width,
    height,
    top: y,
    left: x,
    right: x + width,
    bottom: y + height,
    toJSON() {
      return {};
    },
  };
}

export function getHorizontalSliderRect(width = 100): DOMRect {
  return makeRect(0, 0, width, 10);
}

export function dispatchPointerEvent(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: PointerEventInit = {},
): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  flushSync();
  return event;
}

export function dispatchTouchEvent(
  target: EventTarget,
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  touches: TouchPoint[],
): TouchEvent {
  const changedTouches = touches.map((touch) => makeTouchObject(target, touch));
  const activeTouches = type === 'touchend' || type === 'touchcancel' ? [] : changedTouches;
  let event: TouchEvent;
  try {
    event = new TouchEvent(type, {
      bubbles: true,
      cancelable: true,
      changedTouches,
      touches: activeTouches,
      targetTouches: activeTouches,
    });
  } catch {
    event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent;
    Object.defineProperties(event, {
      changedTouches: { value: changedTouches },
      touches: { value: activeTouches },
      targetTouches: { value: activeTouches },
    });
  }
  target.dispatchEvent(event);
  flushSync();
  return event;
}
