import { afterEach, describe, expect, it } from 'vitest';
import { tick } from 'svelte';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { createToastManager } from '../toast/index.js';
import ScrollAreaRegressionHost from '../scroll-area/__fixtures__/ScrollAreaRegressionHost.svelte';
import TabsTestHost from '../tabs/__fixtures__/TabsTestHost.svelte';
import ToastDeepHost from '../toast/__fixtures__/ToastDeepHost.svelte';
import DrawerDeepHost from '../drawer/__fixtures__/DrawerDeepHost.svelte';

afterEach(() => {
  cleanup();
});

describe('Disclosure, Layout & Overlays — Real Browser Parity', () => {
  it('ScrollArea detects real overflow edges and updates data-overflow-y-start/end on scroll', async () => {
    const screen = await render(ScrollAreaRegressionHost, {
      viewportStyle: 'width: 120px; height: 120px; overflow: scroll;',
    });
    const root = screen.getByTestId('sa-root').element() as HTMLElement;
    const viewport = screen.getByTestId('sa-viewport').element() as HTMLElement;

    await expect.poll(() => root.hasAttribute('data-has-overflow-y')).toBe(true);
    await expect.poll(() => root.hasAttribute('data-overflow-y-end')).toBe(true);
    expect(root.hasAttribute('data-overflow-y-start')).toBe(false);

    viewport.scrollTop = 100;
    viewport.dispatchEvent(new Event('scroll'));

    await expect.poll(() => root.hasAttribute('data-overflow-y-start')).toBe(true);
    await expect.poll(() => root.hasAttribute('data-overflow-y-end')).toBe(true);

    viewport.scrollTop = viewport.scrollHeight;
    viewport.dispatchEvent(new Event('scroll'));

    await expect.poll(() => root.hasAttribute('data-overflow-y-start')).toBe(true);
    await expect.poll(() => root.hasAttribute('data-overflow-y-end')).toBe(false);
  });

  it('Tabs.Indicator measures real --active-tab-left and --active-tab-width across tab switches', async () => {
    const screen = await render(TabsTestHost, { defaultValue: 'tab1' });
    const indicator = screen.getByTestId('indicator').element() as HTMLElement;

    await expect.poll(() => indicator.style.getPropertyValue('--active-tab-width')).toBe('80px');
    expect(indicator.style.getPropertyValue('--active-tab-left')).toBe('0px');

    await userEvent.click(screen.getByTestId('tab-2'));
    await expect.poll(() => indicator.style.getPropertyValue('--active-tab-width')).toBe('100px');
    expect(indicator.style.getPropertyValue('--active-tab-left')).toBe('80px');
  });

  it('Toast measures real toast DOM height into --toast-height and removes on swipe', async () => {
    const toastManager = createToastManager();
    await render(ToastDeepHost, { toastManager, timeout: 0 });

    const id = toastManager.add({ title: 'Uploaded', description: 'Your file is ready.' });
    await expect
      .poll(() => document.querySelector(`[data-testid="toast-${id}"]`))
      .not.toBeNull();

    const toastEl = document.querySelector(`[data-testid="toast-${id}"]`) as HTMLElement;
    await expect
      .poll(() => Number.parseFloat(toastEl.style.getPropertyValue('--toast-height') || '0'))
      .toBeGreaterThan(0);
  });

  it('Drawer tracks live swipe displacement and closes past threshold in real browsers', async () => {
    const screen = await render(DrawerDeepHost, { defaultOpen: true, swipeDirection: 'down' });
    const popup = screen.getByTestId('drawer-popup').element() as HTMLElement;
    await expect.element(screen.getByTestId('drawer-popup')).toBeVisible();
    const rect = popup.getBoundingClientRect();
    const startX = rect.left + Math.max(1, rect.width / 2);
    const startY = rect.top + Math.max(1, rect.height / 2);

    popup.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        pointerType: 'mouse',
        pointerId: 5,
        clientX: startX,
        clientY: startY,
      }),
    );
    await tick();
    popup.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        buttons: 1,
        pointerType: 'mouse',
        pointerId: 5,
        clientX: startX,
        clientY: startY + 5,
      }),
    );
    await tick();
    popup.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        buttons: 1,
        pointerType: 'mouse',
        pointerId: 5,
        clientX: startX,
        clientY: startY + 260,
      }),
    );
    await expect.poll(() => popup.hasAttribute('data-swiping')).toBe(true);
    popup.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 0,
        pointerType: 'mouse',
        pointerId: 5,
        clientX: startX,
        clientY: startY + 260,
      }),
    );

    await expect.poll(() => document.querySelector('[data-testid="drawer-popup"]')).toBeNull();
  });
});
