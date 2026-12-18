import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/svelte';
import { cleanup, render } from 'vitest-browser-svelte';
import { userEvent as browserUserEvent } from 'vitest/browser';
import rtlUserEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import NavMenuTriggerHost from '../__fixtures__/NavMenuTriggerHost.svelte';
import InlineSubmenuHoverHandoffHost from '../__fixtures__/InlineSubmenuHoverHandoffHost.svelte';

function getPopupWidthCalls(calls: Array<[property: string, value: string, priority?: string]>) {
  return calls.filter((call) => call[0] === '--popup-width').map((call) => call[1]);
}

function getPositionerWidthCalls(
  calls: Array<[property: string, value: string, priority?: string]>,
) {
  return calls.filter((call) => call[0] === '--positioner-width').map((call) => call[1]);
}

beforeEach(async () => {
  globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
  await browserUserEvent.hover(document.body, { force: true, position: { x: 0, y: 0 } });
});

afterEach(() => {
  cleanup();
});

describe('<NavigationMenu.Trigger /> (browser)', () => {
  it.each([
    ['ArrowDown', '{ArrowDown}'],
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('keeps focus on the trigger when opened with %s', async (_keyName, key) => {
    const screen = await render(NavMenuTriggerHost, { scenario: 'keyboard-keep-focus' });

    const trigger = screen.getByRole('button', { name: 'Overview' }).element() as HTMLElement;
    trigger.focus();

    await browserUserEvent.keyboard(key);

    await expect.element(screen.getByRole('link', { name: 'Quick Start' })).toBeVisible();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    expect(document.activeElement).toBe(trigger);
  });

  it('handles focus and positioner height', async () => {
    const screen = await render(NavMenuTriggerHost, { scenario: 'focus-and-height' });

    const overviewButton = screen
      .getByRole('button', { name: 'Overview' })
      .element() as HTMLElement;
    overviewButton.focus();

    await browserUserEvent.keyboard('{ArrowDown}');
    await tick();

    await expect.poll(() => document.querySelector('[data-testid="positioner"]')).not.toBeNull();
    const positioner = document.querySelector('[data-testid="positioner"]') as HTMLElement;
    await expect
      .poll(() => {
        const h = parseInt(
          getComputedStyle(positioner).getPropertyValue('--positioner-height'),
          10,
        );
        return h > 0 && h < 30;
      })
      .toBe(true);
    const singleRowHeight = parseInt(
      getComputedStyle(positioner).getPropertyValue('--positioner-height'),
      10,
    );

    const overviewLink = screen.getByRole('link', { name: 'Quick Start' }).element() as HTMLElement;
    expect(document.activeElement).toBe(overviewButton);

    await browserUserEvent.tab();
    await expect.poll(() => document.activeElement).toBe(overviewLink);

    await browserUserEvent.tab({ shift: true });
    await expect.poll(() => document.activeElement).toBe(overviewButton);

    await browserUserEvent.keyboard('{ArrowRight}');
    const handbookButton = screen
      .getByRole('button', { name: 'Handbook' })
      .element() as HTMLElement;
    await expect.poll(() => document.activeElement).toBe(handbookButton);

    await browserUserEvent.keyboard('{ArrowDown}');
    await tick();

    await expect
      .poll(() => {
        const h = parseInt(
          getComputedStyle(positioner).getPropertyValue('--positioner-height'),
          10,
        );
        return Math.abs(h - singleRowHeight * 2) <= 2;
      })
      .toBe(true);

    const handbookLink = screen
      .getByRole('link', { name: 'Styling Base UI components' })
      .element() as HTMLElement;
    expect(document.activeElement).toBe(handbookButton);

    await browserUserEvent.tab();
    await expect.poll(() => document.activeElement).toBe(handbookLink);

    await browserUserEvent.tab({ shift: true });
    await expect.poll(() => document.activeElement).toBe(handbookButton);

    await browserUserEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => document.activeElement).toBe(overviewButton);

    await browserUserEvent.keyboard('{ArrowDown}');
    await tick();
    await expect
      .poll(() => {
        const h = parseInt(
          getComputedStyle(positioner).getPropertyValue('--positioner-height'),
          10,
        );
        return Math.abs(h - singleRowHeight) <= 2;
      })
      .toBe(true);
    expect(document.activeElement).toBe(overviewButton);
  });

  it('handles positioner width correctly', async () => {
    const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });
    const screen = await render(NavMenuTriggerHost, { scenario: 'positioner-width' });

    const noContentButton = screen
      .getByRole('button', { name: 'noContent' })
      .element() as HTMLElement;
    const withContentButton = screen
      .getByRole('button', { name: 'withContent' })
      .element() as HTMLElement;

    await user.pointer([
      { target: withContentButton },
      { target: noContentButton, releasePrevious: true },
      { target: withContentButton, releasePrevious: true },
    ]);

    await expect
      .element(screen.getByRole('link', { name: 'Styling Base UI components' }))
      .toBeVisible();

    const positioner = document.querySelector('[data-testid="positioner"]') as HTMLElement;
    const link = screen
      .getByRole('link', { name: 'Styling Base UI components' })
      .element() as HTMLElement;
    const expectedWidth = Math.round(link.getBoundingClientRect().width);

    await expect
      .poll(() => {
        const w = parseInt(getComputedStyle(positioner).getPropertyValue('--positioner-width'), 10);
        return Math.abs(w - expectedWidth) <= 2;
      })
      .toBe(true);
  });

  it('repositions the positioner when switching triggers via hover', async () => {
    const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });
    const screen = await render(NavMenuTriggerHost, { scenario: 'reposition-hover' });

    const overviewButton = screen
      .getByRole('button', { name: 'Overview' })
      .element() as HTMLElement;
    const handbookButton = screen
      .getByRole('button', { name: 'Handbook' })
      .element() as HTMLElement;

    await user.pointer([{ target: overviewButton }]);
    await expect.element(screen.getByRole('link', { name: 'Overview Link' })).toBeVisible();

    const positioner = document.querySelector('[data-testid="positioner"]') as HTMLElement;
    const firstLeft = positioner.getBoundingClientRect().left;

    await user.pointer([{ target: handbookButton, releasePrevious: true }]);
    await expect.element(screen.getByRole('link', { name: 'Handbook Link' })).toBeVisible();

    await expect
      .poll(() => Math.abs(positioner.getBoundingClientRect().left - firstLeft))
      .toBeGreaterThan(20);
  });

  it('does not let a previously hovered trigger reapply popup sizes after a later switch', async () => {
    const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });
    const screen = await render(NavMenuTriggerHost, { scenario: 'rapid-hover-sizing' });

    const productBtn = screen.getByRole('button', { name: 'Product' }).element() as HTMLElement;
    const solutionsBtn = screen.getByRole('button', { name: 'Solutions' }).element() as HTMLElement;

    await user.hover(productBtn);

    const popupRoot = await waitFor(() => {
      const el = document.querySelector('[data-testid="popup-root"]') as HTMLElement | null;
      expect(el).not.toBeNull();
      return el!;
    });
    const setPropertySpy = vi.spyOn(popupRoot.style, 'setProperty');
    const getWidthCallsSince = (startIndex = 0) =>
      getPopupWidthCalls(
        setPropertySpy.mock.calls.slice(startIndex) as Array<
          [property: string, value: string, priority?: string]
        >,
      );

    await waitFor(() => {
      expect(popupRoot.style.getPropertyValue('--popup-width')).toBe('700px');
    });

    const callsBeforeSolutionsHover = setPropertySpy.mock.calls.length;

    await user.hover(solutionsBtn);
    await expect.element(screen.getByText('Solutions panel')).toBeVisible();

    await expect.poll(() => getWidthCallsSince(callsBeforeSolutionsHover)).toContain('500px');

    await expect
      .poll(() => popupRoot.style.getPropertyValue('--popup-width'), { timeout: 3000 })
      .toBe('auto');

    const popupWidthCallsAfterSwitch = getWidthCallsSince(callsBeforeSolutionsHover);
    const solutionsWidthIndex = popupWidthCallsAfterSwitch.indexOf('500px');
    expect(popupWidthCallsAfterSwitch.slice(solutionsWidthIndex + 1)).not.toContain('700px');

    setPropertySpy.mockRestore();
  });

  it('does not let interrupted mutation resizing reapply popup sizes after a later switch', async () => {
    const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });
    const screen = await render(NavMenuTriggerHost, { scenario: 'rapid-hover-sizing' });

    const productBtn = screen.getByRole('button', { name: 'Product' }).element() as HTMLElement;
    const solutionsBtn = screen.getByRole('button', { name: 'Solutions' }).element() as HTMLElement;

    await user.hover(productBtn);

    const popupRoot = await waitFor(() => {
      const el = document.querySelector('[data-testid="popup-root"]') as HTMLElement | null;
      expect(el).not.toBeNull();
      return el!;
    });
    const positioner = popupRoot.parentElement as HTMLElement;
    const setPositionerPropertySpy = vi.spyOn(positioner.style, 'setProperty');
    const getPositionerWidthCallsSince = (startIndex = 0) =>
      getPositionerWidthCalls(
        setPositionerPropertySpy.mock.calls.slice(startIndex) as Array<
          [property: string, value: string, priority?: string]
        >,
      );

    await waitFor(() => {
      expect(positioner.style.getPropertyValue('--positioner-width')).toBe('700px');
    });

    let popupWidth = 700;
    let popupHeight = 420;

    Object.defineProperty(popupRoot, 'offsetWidth', {
      configurable: true,
      get: () => popupWidth,
    });
    Object.defineProperty(popupRoot, 'offsetHeight', {
      configurable: true,
      get: () => popupHeight,
    });

    popupRoot.style.setProperty('--popup-width', '700px');
    popupRoot.style.setProperty('--popup-height', '420px');

    popupWidth = 760;
    popupHeight = 460;
    await user.click(
      screen.getByRole('button', { name: 'Expand Product' }).element() as HTMLElement,
    );

    await expect
      .poll(() =>
        setPositionerPropertySpy.mock.calls.some(
          (call) => call[0] === '--positioner-width' && call[1] === '760px',
        ),
      )
      .toBe(true);

    popupWidth = 500;
    popupHeight = 320;
    const callsBeforeSolutionsHover = setPositionerPropertySpy.mock.calls.length;

    await user.hover(solutionsBtn);
    await expect.element(screen.getByText('Solutions panel')).toBeVisible();

    await expect
      .poll(() => getPositionerWidthCallsSince(callsBeforeSolutionsHover))
      .toContain('500px');

    await expect.poll(() => positioner.style.getPropertyValue('--positioner-width')).toBe('500px');

    const positionerWidthCallsAfterSwitch = getPositionerWidthCallsSince(callsBeforeSolutionsHover);
    const solutionsWidthIndex = positionerWidthCallsAfterSwitch.indexOf('500px');
    expect(positionerWidthCallsAfterSwitch.slice(solutionsWidthIndex + 1)).not.toContain('760px');

    setPositionerPropertySpy.mockRestore();
  });

  it('releases the pointer-events lock on the list when the open trigger unmounts', async () => {
    const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });
    let navigate = () => {};
    const screen = await render(NavMenuTriggerHost, {
      scenario: 'active-item-drops-trigger',
      registerNavigate: (fn: () => void) => {
        navigate = fn;
      },
    });

    const list = screen.getByTestId('list').element() as HTMLElement;
    const triggerA = screen.getByRole('button', { name: 'A' }).element() as HTMLElement;

    await user.pointer([{ target: triggerA }]);
    await expect.element(screen.getByRole('link', { name: 'A link' })).toBeVisible();
    await expect.poll(() => list.style.pointerEvents).toBe('none');

    navigate();
    await tick();

    await expect.poll(() => list.style.pointerEvents).toBe('');
  });

  it('releases the pointer-events lock when the pointer sweeps across a trigger without the menu opening', async () => {
    const user = rtlUserEvent.setup({ pointerEventsCheck: 0 });
    const screen = await render(NavMenuTriggerHost, { scenario: 'sweep-without-opening' });

    const list = screen.getByTestId('list').element() as HTMLElement;
    const triggerA = screen.getByRole('button', { name: 'A' }).element() as HTMLElement;

    await user.pointer([{ target: triggerA }, { target: document.body }]);

    await expect.poll(() => list.style.pointerEvents).toBe('');
    expect(document.querySelector('a[href="#a"]')).toBe(null);
  });

  it('keeps the inline branch open while moving across the submenu gap into the popup', async () => {
    const screen = await render(InlineSubmenuHoverHandoffHost);

    const productTrigger = screen.getByTestId('trigger-product');
    const contentProduct = screen.getByTestId('content-product');
    const contentDevelopers = screen.getByTestId('content-developers');
    const compositionTrigger = screen.getByTestId('trigger-composition');

    await browserUserEvent.hover(productTrigger);
    await expect.element(contentProduct).toBeVisible();
    await expect.element(contentDevelopers).toBeVisible();

    await browserUserEvent.hover(compositionTrigger);
    const compositionPopup = screen.getByTestId('content-composition');
    const compositionPositioner = screen.getByTestId('positioner-composition');
    await expect.element(compositionPopup).toBeVisible();

    const triggerEl = compositionTrigger.element() as HTMLElement;
    const positionerEl = compositionPositioner.element() as HTMLElement;

    // Wait for Floating UI to finish positioning the popup to the right of the trigger
    await expect
      .poll(
        () => positionerEl.getBoundingClientRect().left > triggerEl.getBoundingClientRect().right,
      )
      .toBe(true);

    const triggerBox = triggerEl.getBoundingClientRect();
    const positionerBox = positionerEl.getBoundingClientRect();

    // Move across the gap from right edge of trigger to the popup in incremental steps
    const startX = triggerBox.right - 2;
    const startY = triggerBox.top + triggerBox.height / 2;
    const endX = positionerBox.left + 8;
    const endY = positionerBox.top + positionerBox.height / 2;

    triggerEl.dispatchEvent(
      new MouseEvent('mouseleave', {
        bubbles: false,
        clientX: startX + 2,
        clientY: startY,
        relatedTarget: document.body,
      }),
    );
    const steps = 16;
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      document.body.dispatchEvent(
        new MouseEvent('mousemove', {
          bubbles: true,
          clientX: startX + (endX - startX) * t,
          clientY: startY + (endY - startY) * t,
        }),
      );
    }
    positionerEl.dispatchEvent(
      new PointerEvent('pointerenter', {
        bubbles: false,
        pointerType: 'mouse',
        clientX: endX,
        clientY: endY,
      }),
    );
    positionerEl.dispatchEvent(
      new MouseEvent('mouseenter', {
        bubbles: false,
        clientX: endX,
        clientY: endY,
      }),
    );
    await browserUserEvent.hover(compositionPopup);

    await expect.element(contentProduct).toBeVisible();
    await expect.element(contentDevelopers).toBeVisible();
    await expect.element(compositionPopup).toBeVisible();
  });
});
