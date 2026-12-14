export function getTestId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.querySelector<T>(`[data-testid="${id}"]`);
  if (!el) {
    throw new Error(`Expected element with data-testid="${id}"`);
  }
  return el;
}

export function createTouch(target: EventTarget, point: { clientX: number; clientY: number }) {
  if (typeof Touch === 'function') {
    try {
      return new Touch({
        identifier: 1,
        target,
        ...point,
      });
    } catch {
      // Safari/WebKit exposes `Touch` as a function but throws `Illegal constructor` on `new Touch(...)`.
    }
  }

  return {
    identifier: 1,
    target,
    ...point,
  };
}

export function dispatchTouchStart(
  target: EventTarget,
  points: Array<{ clientX: number; clientY: number }>,
): Event {
  const event = new Event('touchstart', { bubbles: true, cancelable: true, composed: true });
  const touches = points.map((p) => createTouch(target, p));
  Object.defineProperties(event, {
    touches: { value: touches, configurable: true },
    changedTouches: { value: touches, configurable: true },
  });
  target.dispatchEvent(event);
  return event;
}

export function dispatchTouchMove(
  target: EventTarget,
  points: Array<{ clientX: number; clientY: number }>,
): Event {
  const event = new Event('touchmove', { bubbles: true, cancelable: true, composed: true });
  const touches = points.map((p) => createTouch(target, p));
  Object.defineProperties(event, {
    touches: { value: touches, configurable: true },
    changedTouches: { value: touches, configurable: true },
  });
  target.dispatchEvent(event);
  return event;
}

export function createNativeTouchEnd(
  target: EventTarget,
  point: { clientX: number; clientY: number },
) {
  const touchEnd = new Event('touchend', { bubbles: true, cancelable: true, composed: true });
  Object.defineProperty(touchEnd, 'changedTouches', {
    value: [createTouch(target, point)],
    configurable: true,
  });
  Object.defineProperty(touchEnd, 'touches', {
    value: [],
    configurable: true,
  });
  return touchEnd;
}

export function createNativeTouchCancel(
  target: EventTarget,
  point: { clientX: number; clientY: number },
) {
  const touchCancel = new Event('touchcancel', {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  Object.defineProperty(touchCancel, 'changedTouches', {
    value: [createTouch(target, point)],
    configurable: true,
  });
  Object.defineProperty(touchCancel, 'touches', {
    value: [],
    configurable: true,
  });
  return touchCancel;
}

export function mockVisualViewport(height: number) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'visualViewport');
  const listeners = new Map<string, Set<EventListener>>();

  const visualViewport: Pick<VisualViewport, 'addEventListener' | 'removeEventListener'> & {
    height: number;
    scale: number;
    offsetTop: number;
  } = {
    height,
    offsetTop: 0,
    scale: 1,
    addEventListener(type: string, listener: EventListener) {
      if (!listeners.has(type)) {
        listeners.set(type, new Set());
      }

      listeners.get(type)?.add(listener);
    },
    removeEventListener(type: string, listener: EventListener) {
      listeners.get(type)?.delete(listener);
    },
  };

  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: visualViewport as VisualViewport,
  });

  function emit(type: string) {
    listeners.get(type)?.forEach((listener) => listener(new Event(type)));
  }

  return {
    restore() {
      if (originalDescriptor) {
        Object.defineProperty(window, 'visualViewport', originalDescriptor);
      } else {
        Object.defineProperty(window, 'visualViewport', {
          configurable: true,
          value: undefined,
        });
      }
    },
    resize(nextHeight: number) {
      visualViewport.height = nextHeight;
      emit('resize');
    },
    setScale(nextScale: number) {
      visualViewport.scale = nextScale;
      emit('resize');
    },
    scroll(nextOffsetTop: number, nextHeight?: number) {
      visualViewport.offsetTop = nextOffsetTop;
      if (nextHeight !== undefined) {
        visualViewport.height = nextHeight;
      }
      emit('scroll');
    },
  };
}

export function mockWindowInnerHeight(innerHeight: number) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'innerHeight');

  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: innerHeight,
  });

  return () => {
    if (originalDescriptor) {
      Object.defineProperty(window, 'innerHeight', originalDescriptor);
    }
  };
}

export function mockResizableInnerHeight(initialHeight: number) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  let innerHeight = initialHeight;

  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    get: () => innerHeight,
  });

  return {
    resize(nextHeight: number) {
      innerHeight = nextHeight;
      window.dispatchEvent(new Event('resize'));
    },
    restore() {
      if (originalDescriptor) {
        Object.defineProperty(window, 'innerHeight', originalDescriptor);
      }
    },
  };
}

export function mockSmallViewportHeight(initialHeight: number) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetHeight',
  )!;
  let smallViewportHeight = initialHeight;

  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.style.height === '100svh'
        ? smallViewportHeight
        : originalDescriptor.get!.call(this);
    },
  });

  return {
    set(nextHeight: number) {
      smallViewportHeight = nextHeight;
    },
    restore() {
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalDescriptor);
    },
  };
}

export async function flushAnimationFrames(count: number) {
  for (let i = 0; i < count; i += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }
}

export function flushMicrotasks(): Promise<void> {
  return Promise.resolve();
}
