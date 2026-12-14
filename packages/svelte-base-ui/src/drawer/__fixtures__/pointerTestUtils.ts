export interface TimedSwipeStep {
  type: 'down' | 'move' | 'up';
  x: number;
  y: number;
  time: number;
}

export function createPointerEventWithTime(
  type: string,
  init: PointerEventInit & { timeStamp?: number } = {},
): PointerEvent {
  const { timeStamp, ...rest } = init;
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    ...rest,
  });
  if (typeof timeStamp === 'number') {
    Object.defineProperty(event, 'timeStamp', {
      configurable: true,
      value: timeStamp,
    });
  }
  return event;
}

export const firePointer = {
  down(element: EventTarget, init: PointerEventInit & { timeStamp?: number } = {}) {
    return element.dispatchEvent(createPointerEventWithTime('pointerdown', init));
  },
  move(element: EventTarget, init: PointerEventInit & { timeStamp?: number } = {}) {
    return element.dispatchEvent(createPointerEventWithTime('pointermove', init));
  },
  up(element: EventTarget, init: PointerEventInit & { timeStamp?: number } = {}) {
    return element.dispatchEvent(createPointerEventWithTime('pointerup', init));
  },
  cancel(element: EventTarget, init: PointerEventInit & { timeStamp?: number } = {}) {
    return element.dispatchEvent(createPointerEventWithTime('pointercancel', init));
  },
};

export async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

export function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

export async function simulateTimedSwipe(
  element: HTMLElement,
  steps: TimedSwipeStep[],
): Promise<void> {
  for (const step of steps) {
    const init = {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: step.x,
      clientY: step.y,
      timeStamp: step.time,
    };

    if (step.type === 'down') {
      firePointer.down(element, { ...init, button: 0, buttons: 1 });
    } else if (step.type === 'move') {
      firePointer.move(element, { ...init, buttons: 1 });
    } else {
      firePointer.up(element, { ...init, button: 0, buttons: 0 });
    }

    await flushMicrotasks();
  }
}

export async function simulateTimedRightSwipe(
  element: HTMLElement,
  startX: number,
  endX: number,
  startTime: number,
  moveTime: number,
  endTime: number,
): Promise<void> {
  await simulateTimedSwipe(element, [
    { type: 'down', x: startX, y: 100, time: startTime },
    { type: 'move', x: startX + 1, y: 100, time: moveTime },
    { type: 'move', x: endX, y: 100, time: endTime - 1 },
    { type: 'up', x: endX, y: 100, time: endTime },
  ]);
}

export async function simulateTimedDownSwipe(
  element: HTMLElement,
  startY: number,
  endY: number,
  startTime: number,
  moveTime: number,
  endTime: number,
  settleTime?: number,
): Promise<void> {
  const resolvedSettleTime =
    typeof settleTime === 'number' && Number.isFinite(settleTime) ? settleTime : null;

  await simulateTimedSwipe(element, [
    { type: 'down', x: 100, y: startY, time: startTime },
    { type: 'move', x: 100, y: startY + 1, time: moveTime },
    ...(resolvedSettleTime !== null
      ? ([{ type: 'move', x: 100, y: endY - 1, time: resolvedSettleTime }] as TimedSwipeStep[])
      : []),
    { type: 'move', x: 100, y: endY, time: endTime - 1 },
    { type: 'up', x: 100, y: endY, time: endTime },
  ]);
}

export function mockResizeObserver(): () => void {
  const original = globalThis.ResizeObserver;
  if (typeof original === 'function') {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as typeof ResizeObserver;
  }
  return () => {
    if (typeof original === 'function') {
      globalThis.ResizeObserver = original;
    }
  };
}

export function setupSwipeTestEnv() {
  const originalElementFromPoint = document.elementFromPoint;
  const restoreResizeObserver = mockResizeObserver();
  return {
    pointAt(element: Element) {
      document.elementFromPoint = () => element;
    },
    cleanup() {
      document.elementFromPoint = originalElementFromPoint;
      restoreResizeObserver();
    },
  };
}
