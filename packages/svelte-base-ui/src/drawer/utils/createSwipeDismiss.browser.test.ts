import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import SwipeDismissHost from './__fixtures__/SwipeDismissHost.svelte';

function createTouch(target: EventTarget, point: { clientX: number; clientY: number }) {
  if (typeof Touch === 'function') {
    try {
      return new Touch({
        identifier: 1,
        target,
        ...point,
      });
    } catch {
      // Safari/WebKit throws `Illegal constructor` on `new Touch(...)`.
    }
  }

  return { identifier: 1, target, ...point } as unknown as Touch;
}

function dispatchTouch(
  element: EventTarget,
  type: 'touchstart' | 'touchmove' | 'touchend',
  point: { clientX: number; clientY: number },
): boolean {
  const touch = createTouch(element, point);
  const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
  Object.defineProperties(event, {
    touches: { configurable: true, value: type === 'touchend' ? [] : [touch] },
    changedTouches: { configurable: true, value: [touch] },
  });
  return element.dispatchEvent(event);
}

function byTestId(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!el) {
    throw new Error(`Missing [data-testid="${id}"]`);
  }
  return el;
}

describe('createSwipeDismiss (browser)', () => {
  it('starts a touch swipe when the page scroller is `body`', async () => {
    const onSwipeStart = vi.fn();

    const { body } = document;
    const html = document.documentElement;
    const previousBodyStyle = body.style.cssText;
    const previousHtmlStyle = html.style.cssText;
    // A reset that turns `body` into a real scroll container instead of letting its overflow
    // propagate to the viewport.
    html.style.cssText = 'height: 100%; overflow-y: auto';
    body.style.cssText = 'height: 100%; overflow-y: auto';

    try {
      render(SwipeDismissHost, {
        testId: 'el',
        mode: 'touch',
        directions: ['down'],
        bodySpacerHeight: 5000,
        extraStyle: { position: 'fixed', inset: '0' },
        onSwipeStart,
      });
      await tick();

      // Being at the start edge is what made the upward move fail: it can only pass the
      // scroll-edge gate when the container is scrolled to the end.
      expect(body.scrollTop).toBe(0);
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);

      const element = byTestId('el');
      dispatchTouch(element, 'touchstart', { clientX: 50, clientY: 300 });
      dispatchTouch(element, 'touchmove', { clientX: 50, clientY: 260 });

      expect(onSwipeStart).toHaveBeenCalledTimes(1);
    } finally {
      body.style.cssText = previousBodyStyle;
      html.style.cssText = previousHtmlStyle;
    }
  });

  it('keeps gating on a scrollable descendant of the other axis when `body` scrolls the page', async () => {
    const onSwipeStart = vi.fn();

    const { body } = document;
    const html = document.documentElement;
    const previousBodyStyle = body.style.cssText;
    const previousHtmlStyle = html.style.cssText;
    html.style.cssText = 'height: 100%; overflow-y: auto';
    body.style.cssText = 'height: 100%; overflow-y: auto';

    try {
      render(SwipeDismissHost, {
        testId: 'el',
        mode: 'touch',
        directions: ['right'],
        bodySpacerHeight: 5000,
        extraStyle: { position: 'fixed', inset: '0' },
        childVariant: 'scrollable-cross-axis',
        onSwipeStart,
      });
      await tick();

      const scroll = byTestId('scroll');
      // Away from the start edge, so the horizontal scroller must refuse the rightward swipe.
      scroll.scrollLeft = 20;

      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
      expect(scroll.scrollLeft).toBeGreaterThan(0);

      dispatchTouch(scroll, 'touchstart', { clientX: 50, clientY: 300 });
      dispatchTouch(scroll, 'touchmove', { clientX: 90, clientY: 300 });

      expect(onSwipeStart).not.toHaveBeenCalled();
    } finally {
      body.style.cssText = previousBodyStyle;
      html.style.cssText = previousHtmlStyle;
    }
  });

  describe('touch arbitration over scroll containers', () => {
    it('starts a vertical swipe over a horizontal scroller once the swipe axis passes the slop', async () => {
      const onSwipeStart = vi.fn();
      render(SwipeDismissHost, {
        testId: 'el',
        mode: 'touch',
        directions: ['down'],
        extraStyle: { position: 'fixed', top: '0', left: '0', width: '200px', height: '200px' },
        childVariant: 'scrollable-cross-axis',
        onSwipeStart,
      });
      await tick();

      const scroll = byTestId('scroll');
      dispatchTouch(scroll, 'touchstart', { clientX: 100, clientY: 100 });
      dispatchTouch(scroll, 'touchmove', { clientX: 101, clientY: 103 });
      expect(onSwipeStart).not.toHaveBeenCalled();

      dispatchTouch(scroll, 'touchmove', { clientX: 101, clientY: 120 });
      expect(onSwipeStart).toHaveBeenCalledTimes(1);
    });

    it('does not start a vertical swipe when a horizontal drag over a horizontal scroller wins the gesture', async () => {
      const onSwipeStart = vi.fn();
      render(SwipeDismissHost, {
        testId: 'el',
        mode: 'touch',
        directions: ['down'],
        extraStyle: { position: 'fixed', top: '0', left: '0', width: '200px', height: '200px' },
        childVariant: 'scrollable-cross-axis',
        onSwipeStart,
      });
      await tick();

      const scroll = byTestId('scroll');
      dispatchTouch(scroll, 'touchstart', { clientX: 100, clientY: 100 });
      dispatchTouch(scroll, 'touchmove', { clientX: 120, clientY: 102 });
      dispatchTouch(scroll, 'touchmove', { clientX: 120, clientY: 150 });
      expect(onSwipeStart).not.toHaveBeenCalled();
    });
  });
});
