import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { flushMicrotasks } from '../__fixtures__/pointerTestUtils.js';
import DrawerViewportHost from './__fixtures__/DrawerViewportHost.svelte';

function createTouch(target: EventTarget, point: { clientX: number; clientY: number }) {
  if (typeof Touch === 'function') {
    try {
      return new Touch({ identifier: 1, target, ...point });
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

describe('<Drawer.Viewport /> (browser)', () => {
  it('starts a swipe inside a shadow root using real hit testing', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadowRoot = host.attachShadow({ mode: 'open' });

    try {
      render(DrawerViewportHost, { mode: 'shadow-real', container: shadowRoot });
      await tick();

      const popup = shadowRoot.querySelector<HTMLElement>('[data-testid="popup"]')!;
      const backdrop = shadowRoot.querySelector<HTMLElement>('[data-testid="backdrop"]')!;
      expect(popup).not.toBeNull();
      expect(backdrop).not.toBeNull();

      dispatchTouch(popup, 'touchstart', { clientX: 100, clientY: 100 });
      dispatchTouch(popup, 'touchmove', { clientX: 100, clientY: 125 });

      await expect.poll(() => backdrop.getAttribute('data-swiping')).toBe('');

      dispatchTouch(popup, 'touchend', { clientX: 100, clientY: 125 });
    } finally {
      host.remove();
    }
  });

  it('allows touch gestures on a portaled combobox popup without starting drawer swipe', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'portaled-combobox', onOpenChange: handleOpenChange });
    await tick();

    await expect.poll(() => document.querySelector<HTMLElement>('[role="listbox"]')).not.toBeNull();
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!;
    const backdrop = byTestId('backdrop');
    await expect.poll(() => listbox.scrollHeight > listbox.clientHeight).toBe(true);

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => listbox;

    try {
      const rect = listbox.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      dispatchTouch(listbox, 'touchstart', { clientX: x, clientY: rect.top + rect.height - 8 });
      dispatchTouch(listbox, 'touchmove', { clientX: x, clientY: rect.top + rect.height / 2 });
      dispatchTouch(listbox, 'touchmove', { clientX: x, clientY: rect.top + 8 });
      dispatchTouch(listbox, 'touchend', { clientX: x, clientY: rect.top + 8 });
      await flushMicrotasks();

      expect(backdrop.hasAttribute('data-swiping')).toBe(false);
      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(listbox.isConnected).toBe(true);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('starts a swipe away from the page scroll edge when the body is a scroll container', async () => {
    const html = document.documentElement;
    const { body } = document;
    const previousHtmlStyle = html.style.cssText;
    const previousBodyStyle = body.style.cssText;
    html.style.cssText = 'height: 100%; overflow-y: auto';
    body.style.cssText = 'height: 100%; overflow-y: auto';

    try {
      render(DrawerViewportHost, { mode: 'body-scroll-snap' });
      await tick();

      const popup = byTestId('popup');
      const drag = byTestId('drag');
      const backdrop = byTestId('backdrop');

      await expect
        .poll(() => popup.style.getPropertyValue('--drawer-snap-point-offset'))
        .toBe('0px');

      expect(body.scrollTop).toBe(0);
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);

      const rect = drag.getBoundingClientRect();
      const clientX = rect.left + 20;
      const clientY = rect.top + 80;

      dispatchTouch(drag, 'touchstart', { clientX, clientY });
      dispatchTouch(drag, 'touchmove', { clientX, clientY: clientY - 30 });

      await expect.poll(() => backdrop.getAttribute('data-swiping')).toBe('');

      dispatchTouch(drag, 'touchend', { clientX, clientY: clientY - 30 });
    } finally {
      html.style.cssText = previousHtmlStyle;
      body.style.cssText = previousBodyStyle;
    }
  });

  it('does not hijack cross-axis gestures from mixed-axis scroll containers', async () => {
    render(DrawerViewportHost, { mode: 'mixed-axis-scroll' });
    await tick();

    const scroll = byTestId('scroll');
    const backdrop = byTestId('backdrop');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
    scroll.scrollTop = 0;
    scroll.scrollLeft = 40;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      dispatchTouch(scroll, 'touchstart', { clientX: 40, clientY: 0 });
      dispatchTouch(scroll, 'touchmove', { clientX: 10, clientY: 20 });
      await flushMicrotasks();

      expect(backdrop.hasAttribute('data-swiping')).toBe(false);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not block vertical scrolling in right drawers when only vertical overflow exists', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = byTestId('scroll');
    const backdrop = byTestId('backdrop');

    dispatchTouch(scroll, 'touchstart', { clientX: 0, clientY: 20 });
    const dispatched = dispatchTouch(scroll, 'touchmove', { clientX: 0, clientY: 0 });
    await flushMicrotasks();

    expect(dispatched).toBe(true);
    expect(backdrop.hasAttribute('data-swiping')).toBe(false);
  });

  it('does not block vertical scrolling in left drawers when only vertical overflow exists', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'left' });
    await tick();

    const scroll = byTestId('scroll');
    const backdrop = byTestId('backdrop');

    dispatchTouch(scroll, 'touchstart', { clientX: 0, clientY: 20 });
    const dispatched = dispatchTouch(scroll, 'touchmove', { clientX: 0, clientY: 0 });
    await flushMicrotasks();

    expect(dispatched).toBe(true);
    expect(backdrop.hasAttribute('data-swiping')).toBe(false);
  });

  it('does not block horizontal scrolling in down drawers when only horizontal overflow exists', async () => {
    render(DrawerViewportHost, { mode: 'scroll-x', swipeDirection: 'down' });
    await tick();

    const scroll = byTestId('scroll');
    const backdrop = byTestId('backdrop');

    dispatchTouch(scroll, 'touchstart', { clientX: 20, clientY: 0 });
    const dispatched = dispatchTouch(scroll, 'touchmove', { clientX: 0, clientY: 0 });
    await flushMicrotasks();

    expect(dispatched).toBe(true);
    expect(backdrop.hasAttribute('data-swiping')).toBe(false);
  });

  it('does not block horizontal scrolling in up drawers when only horizontal overflow exists', async () => {
    render(DrawerViewportHost, { mode: 'scroll-x', swipeDirection: 'up' });
    await tick();

    const scroll = byTestId('scroll');
    const backdrop = byTestId('backdrop');

    dispatchTouch(scroll, 'touchstart', { clientX: 20, clientY: 0 });
    const dispatched = dispatchTouch(scroll, 'touchmove', { clientX: 0, clientY: 0 });
    await flushMicrotasks();

    expect(dispatched).toBe(true);
    expect(backdrop.hasAttribute('data-swiping')).toBe(false);
  });
});
