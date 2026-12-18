import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { tick } from 'svelte';
import { firePointer, flushMicrotasks } from '../__fixtures__/pointerTestUtils.js';
import DrawerSwipeAreaHost from './__fixtures__/DrawerSwipeAreaHost.svelte';
import DrawerSwipeAreaScrollEdgeHost from './__fixtures__/DrawerSwipeAreaScrollEdgeHost.svelte';

async function dispatchTimedTouch(
  target: Element,
  type: 'touchstart' | 'touchmove' | 'touchend',
  point: { clientX: number; clientY: number },
  timeStamp: number,
  cancelable = true,
) {
  const touch = { identifier: 1, target, ...point };
  const event = new Event(type, { bubbles: true, cancelable });
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' ? [] : [touch] },
    changedTouches: { value: [touch] },
    timeStamp: { value: timeStamp },
  });
  target.dispatchEvent(event);
  await tick();
  await flushMicrotasks();
}

function byTestId(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!el) {
    throw new Error(`Missing [data-testid="${id}"]`);
  }
  return el;
}

function queryTestId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function nextMacrotask() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

async function swipeUp(
  element: HTMLElement,
  startY: number,
  endY: number,
  options: { timeStepMs?: number; beforeRelease?: () => Promise<void> | void } = {},
) {
  const { timeStepMs = 16, beforeRelease } = options;
  let timeStamp = 1;
  const stepY = startY + Math.sign(endY - startY);

  firePointer.down(element, {
    button: 0,
    buttons: 1,
    pointerId: 1,
    clientX: 10,
    clientY: startY,
    pointerType: 'mouse',
    timeStamp,
  });
  await tick();
  await flushMicrotasks();

  timeStamp += timeStepMs;
  firePointer.move(element, {
    pointerId: 1,
    clientX: 10,
    clientY: stepY,
    buttons: 1,
    pointerType: 'mouse',
    timeStamp,
  });
  await tick();
  await flushMicrotasks();

  timeStamp += timeStepMs;
  firePointer.move(element, {
    pointerId: 1,
    clientX: 10,
    clientY: endY,
    buttons: 1,
    pointerType: 'mouse',
    timeStamp,
  });
  await tick();
  await flushMicrotasks();

  if (beforeRelease) {
    await beforeRelease();
    await tick();
    await flushMicrotasks();
  }

  timeStamp += timeStepMs;
  firePointer.up(element, {
    pointerId: 1,
    clientX: 10,
    clientY: endY,
    pointerType: 'mouse',
    timeStamp,
  });
  await tick();
  await flushMicrotasks();
}

describe('<Drawer.SwipeArea /> (browser)', () => {
  it('suppresses a trusted release click that arrives without a preceding pointerdown', async () => {
    const stopPointerDown = (event: Event) => event.stopPropagation();

    try {
      render(DrawerSwipeAreaHost, { mode: 'trusted-release' });
      await tick();

      await swipeUp(byTestId('swipe-area'), 120, 40);
      expect(byTestId('popup').getAttribute('data-open')).toBe('');

      window.addEventListener('pointerdown', stopPointerDown, true);
      await userEvent.click(byTestId('outside-target'), { force: true });
      window.removeEventListener('pointerdown', stopPointerDown, true);

      await nextMacrotask();
      await tick();

      expect(byTestId('popup').getAttribute('data-open')).toBe('');

      await userEvent.click(byTestId('outside-target'), { force: true });

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      window.removeEventListener('pointerdown', stopPointerDown, true);
    }
  });

  it('allows a later click-only activation to dismiss after a swipe', async () => {
    render(DrawerSwipeAreaHost, { mode: 'outside-button' });
    await tick();

    const outside = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Outside',
    )!;
    outside.focus();

    await swipeUp(byTestId('swipe-area'), 120, 40);
    expect(byTestId('popup').getAttribute('data-open')).toBe('');
    expect(document.activeElement).toBe(outside);

    await userEvent.keyboard('{Enter}');

    await expect.poll(() => queryTestId('popup')).toBe(null);
  });

  it('uses a size-based swipe threshold by default', async () => {
    render(DrawerSwipeAreaHost, { mode: 'size-threshold' });
    await tick();

    const swipeArea = byTestId('swipe-area');
    const slowSwipe = {
      timeStepMs: 100,
      async beforeRelease() {
        await expect.poll(() => queryTestId('popup')).not.toBeNull();
        const popup = byTestId('popup');
        Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });
      },
    };

    await swipeUp(swipeArea, 200, 130, slowSwipe);
    expect(swipeArea.getAttribute('data-closed')).toBe('');

    await swipeUp(swipeArea, 200, 80, slowSwipe);
    expect(swipeArea.getAttribute('data-open')).toBe('');
  });

  it('keeps the swipe-area movement on the popup when re-grabbed during close', async () => {
    const prev = (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;

    const styleText = `
      @keyframes swipe-regrab-exit {
        to {
          opacity: 0;
        }
      }

      .swipe-regrab-popup {
        height: 200px;
      }

      .swipe-regrab-popup[data-ending-style] {
        animation: swipe-regrab-exit 200ms;
      }
    `;

    try {
      render(DrawerSwipeAreaHost, { mode: 'regrab-exit', styleText });
      await tick();

      const swipeArea = byTestId('swipe-area');

      await swipeUp(swipeArea, 220, 20);
      expect(swipeArea.getAttribute('data-open')).toBe('');

      const popup = byTestId('popup');

      const closeBtn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Close',
      )!;
      closeBtn.click();

      await expect.poll(() => popup.hasAttribute('data-ending-style')).toBe(true);

      firePointer.down(swipeArea, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 10,
        clientY: 120,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      firePointer.move(swipeArea, {
        pointerId: 1,
        clientX: 10,
        clientY: 40,
        buttons: 1,
        pointerType: 'mouse',
      });
      await tick();
      await flushMicrotasks();

      expect(swipeArea.getAttribute('data-open')).toBe('');
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('120px');
    } finally {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = prev;
    }
  });

  it.each([
    { name: 'cancelable', cancelable: true },
    { name: 'non-cancelable', cancelable: false },
  ])(
    'opens on a single $name touch move flick inside a cross-axis scroll container',
    async ({ cancelable }) => {
      render(DrawerSwipeAreaScrollEdgeHost, { scenario: 'cross-axis-flick' });
      await tick();

      const scroll = byTestId('scroll');
      const swipeArea = byTestId('swipe-area');
      expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);

      await dispatchTimedTouch(swipeArea, 'touchstart', { clientX: 10, clientY: 120 }, 1);
      await dispatchTimedTouch(
        swipeArea,
        'touchmove',
        { clientX: 10, clientY: 40 },
        17,
        cancelable,
      );
      await dispatchTimedTouch(swipeArea, 'touchend', { clientX: 10, clientY: 40 }, 33);

      expect(swipeArea.getAttribute('data-open')).toBe('');
    },
  );

  it.each([
    { name: 'a cross-axis scroll container', axis: 'x' as const },
    { name: 'a scroll container at its edge', axis: 'y' as const },
  ])('keeps the velocity of a single touch move flick inside $name', async ({ axis }) => {
    render(DrawerSwipeAreaScrollEdgeHost, { scenario: 'axis-flick-velocity', axis });
    await tick();

    const scroll = byTestId('scroll');
    const swipeArea = byTestId('swipe-area');
    scroll.scrollTop = scroll.scrollHeight;
    expect(scroll.scrollTop > 0).toBe(axis === 'y');

    // A 20px flick stays below the 40px distance threshold, so only its velocity can open it.
    await dispatchTimedTouch(swipeArea, 'touchstart', { clientX: 10, clientY: 150 }, 1);
    await dispatchTimedTouch(swipeArea, 'touchmove', { clientX: 10, clientY: 130 }, 17);
    expect(swipeArea.getAttribute('data-open')).toBe('');

    await dispatchTimedTouch(swipeArea, 'touchend', { clientX: 10, clientY: 130 }, 33);
    expect(swipeArea.getAttribute('data-open')).toBe('');
  });

  it.each([
    { name: 'opens from the left edge', dir: 'rtl' as const, scrollLeft: -800, dx: 20, open: true },
    {
      name: 'opens from the left edge with fractional content',
      dir: 'rtl' as const,
      width: 999.5,
      scrollLeft: -800,
      tolerance: 1,
      dx: 20,
      open: true,
    },
    { name: 'opens from the right edge', dir: 'rtl' as const, scrollLeft: 0, dx: -20, open: true },
    {
      name: 'stays closed at the opposite edge with 1px of overflow',
      dir: 'rtl' as const,
      width: 201,
      scrollLeft: 0,
      dx: 20,
      open: false,
    },
    { name: 'stays closed midway', dir: 'rtl' as const, scrollLeft: -400, dx: 20, open: false },
    {
      name: 'opens at the left edge of a reversed row',
      dir: 'rtl' as const,
      reverse: true,
      scrollLeft: 0,
      dx: 20,
      open: true,
    },
    {
      name: 'opens at the fractional right edge of a reversed row',
      dir: 'rtl' as const,
      reverse: true,
      zoom: 1.25,
      containerWidth: 200.4,
      width: 999.5,
      scrollLeft: 800,
      tolerance: 2,
      dx: -20,
      open: true,
    },
    {
      name: 'stays closed 2px before the right edge of a reversed row',
      dir: 'rtl' as const,
      reverse: true,
      scrollLeft: 798,
      dx: -20,
      open: false,
    },
    {
      name: 'stays closed midway through a reversed row',
      dir: 'rtl' as const,
      reverse: true,
      scrollLeft: 400,
      dx: -20,
      open: false,
    },
    {
      name: 'opens at the right edge of a reversed row',
      dir: 'ltr' as const,
      reverse: true,
      scrollLeft: 0,
      dx: -20,
      open: true,
    },
    {
      name: 'stays closed midway through a reversed row',
      dir: 'ltr' as const,
      reverse: true,
      scrollLeft: -400,
      dx: 20,
      open: false,
    },
  ])(
    '$name on a flick in a scroll container with dir="$dir"',
    async ({
      dir,
      containerWidth = 200,
      width = 1000,
      reverse = false,
      zoom,
      scrollLeft,
      tolerance = 0,
      dx,
      open,
    }) => {
      render(DrawerSwipeAreaScrollEdgeHost, {
        scenario: 'horizontal-scroll-edges',
        dir,
        swipeDirection: dx > 0 ? 'left' : 'right',
        containerWidth,
        contentWidth: width,
        reverse,
        zoom,
      });
      await tick();

      const scroll = byTestId('scroll');
      const swipeArea = byTestId('swipe-area');
      scroll.scrollLeft = scrollLeft;
      expect(Math.abs(scroll.scrollLeft - scrollLeft)).toBeLessThanOrEqual(tolerance);
      expect(swipeArea.hasAttribute('data-open')).toBe(false);
      expect(swipeArea.style.touchAction).toBe('pan-y');

      const rect = scroll.getBoundingClientRect();
      const x = rect.left + 100;
      const y = rect.top + 100;
      await dispatchTimedTouch(swipeArea, 'touchstart', { clientX: x, clientY: y }, 1);
      await dispatchTimedTouch(swipeArea, 'touchmove', { clientX: x + dx, clientY: y }, 17);
      await dispatchTimedTouch(swipeArea, 'touchend', { clientX: x + dx, clientY: y }, 33);

      expect(swipeArea.hasAttribute('data-open')).toBe(open);
    },
  );
});
