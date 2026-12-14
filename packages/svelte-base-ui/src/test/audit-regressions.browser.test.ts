import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import AuditRegressionsBrowserHost from './__fixtures__/AuditRegressionsBrowserHost.svelte';

describe('Opus audit real-browser regressions (Chromium, WebKit, Firefox)', () => {
  it('Menu: Tab does not trap focus inside default menu popup and dismisses cleanly', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'menu-tab' });
    const trigger = screen.getByTestId('trigger');
    const after = screen.getByTestId('after');

    await trigger.click();
    await expect.element(screen.getByTestId('popup')).toBeVisible();

    await userEvent.keyboard('{Tab}');
    await expect.element(after).toHaveFocus();
  });

  it('ContextMenu: left-clicking inside trigger area dismisses open context menu', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'context-dismiss' });
    const trigger = screen.getByTestId('ctx-trigger');

    await trigger.click({ button: 'right', position: { x: 40, y: 40 } });
    await expect.element(screen.getByTestId('ctx-popup')).toBeVisible();

    // Click at coordinates inside trigger area — backdrop (cutout=null) intercepts and dismisses menu
    await trigger.click({ button: 'left', position: { x: 10, y: 10 }, force: true });
    await expect.element(screen.getByTestId('ctx-popup')).not.toBeInTheDocument();
  });

  it('NavigationMenu: measures --popup-width/--popup-height, moves Tab into portalled content, and restores focus on Escape', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'nav-tab' });
    const trigger = screen.getByTestId('nav-trigger');

    await trigger.click();
    const popup = screen.getByTestId('nav-popup');
    const link = screen.getByTestId('nav-link');
    await expect.element(popup).toBeVisible();
    await expect.element(link).toBeVisible();

    const pos = screen.getByTestId('nav-pos');
    await expect
      .poll(() => parseFloat(pos.element().style.getPropertyValue('--positioner-width') || '0'))
      .toBeGreaterThan(0);
    await expect
      .poll(() => popup.element().style.getPropertyValue('--popup-width'))
      .toBeTruthy();

    await userEvent.keyboard('{Tab}');
    await expect.element(link).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await expect.element(popup).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  it('Slider: track click focuses range input via rAF so ArrowRight immediately increments value', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'slider-focus' });
    const control = screen.getByTestId('slider-control');
    const valueEl = screen.getByTestId('slider-value');

    await control.click({ position: { x: 40, y: 12 } });
    const valAfterClick = Number(valueEl.element().textContent);
    expect(valAfterClick).toBeLessThan(50);

    await expect
      .poll(() => document.activeElement?.getAttribute('type'))
      .toBe('range');

    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => Number(valueEl.element().textContent)).toBe(valAfterClick + 1);
  });

  it('NumberField: typing "15" with min=10 and defaultValue=10 does not snap back after "1"', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'number-type' });
    const input = screen.getByTestId('nf-input');

    await input.click();
    await userEvent.clear(input);
    await userEvent.type(input, '15');
    await expect.element(input).toHaveValue('15');
  });

  it('Select: required native form validation rejects empty and passes after selection', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'select-required' });
    const form = screen.getByTestId('select-form').element() as HTMLFormElement;

    expect(form.checkValidity()).toBe(false);

    await screen.getByTestId('select-trigger').click();
    await screen.getByTestId('opt-dog').click();
    await expect.poll(() => form.checkValidity()).toBe(true);
  });

  it('NavigationMenu: morphs width smoothly between panels and updates when dynamic content is inserted inside open panel', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'nav-resize' });
    const narrowTrigger = screen.getByTestId('nav-trigger-narrow');
    const wideTrigger = screen.getByTestId('nav-trigger-wide');

    await narrowTrigger.click();
    const popup = screen.getByTestId('nav-popup');
    await expect.element(popup).toBeVisible();

    let narrowWidth = 0;
    await expect
      .poll(() => {
        narrowWidth = popup.element().getBoundingClientRect().width;
        return narrowWidth;
      })
      .toBeGreaterThanOrEqual(100);

    // Switch to wide panel -> must animate through an intermediate width before reaching 360px
    let sawIntermediateWidth = false;
    let sampling = true;
    const sampleWidth = () => {
      if (!sampling) return;
      const w = popup.element().getBoundingClientRect().width;
      if (w > narrowWidth + 5 && w < 355) {
        sawIntermediateWidth = true;
      }
      if (!sawIntermediateWidth) {
        requestAnimationFrame(sampleWidth);
      }
    };
    requestAnimationFrame(sampleWidth);

    await wideTrigger.click();
    await expect.element(screen.getByTestId('nav-link-wide')).toBeVisible();

    try {
      await expect
        .poll(() => sawIntermediateWidth, { interval: 16 })
        .toBe(true);
    } finally {
      sampling = false;
    }

    await expect
      .poll(() => popup.element().getBoundingClientRect().width)
      .toBeGreaterThanOrEqual(355);

    // Once the morph animation completes, --popup-width resets back to 'auto' so late-loading content never clips
    await expect
      .poll(() => popup.element().style.getPropertyValue('--popup-width'))
      .toBe('auto');

    // Switch back to narrow, then dynamically insert a 400px block inside the open panel
    await narrowTrigger.click();
    await expect
      .poll(() => popup.element().getBoundingClientRect().width)
      .toBeLessThanOrEqual(150);

    await screen.getByTestId('nav-add-dynamic').click();
    await expect.element(screen.getByTestId('nav-dynamic-wide')).toBeVisible();
    await expect
      .poll(() => popup.element().getBoundingClientRect().width)
      .toBeGreaterThanOrEqual(390);
  });

  it('Menu: press-drag-release ending on a portaled submenu item activates the item instead of cancelOpen', async () => {
    const onSelect = vi.fn();
    const screen = await render(AuditRegressionsBrowserHost, {
      mode: 'menu-submenu-drag',
      onSelect,
    });
    const trigger = screen.getByTestId('trigger').element();

    trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
    const subTrigger = screen.getByTestId('sub-trigger');
    await expect.element(subTrigger).toBeVisible();

    // Legitimate component timer: Menu's 200ms press-drag-release hold threshold
    await new Promise((r) => setTimeout(r, 230));
    await userEvent.hover(subTrigger);
    const subItem = screen.getByTestId('sub-item');
    await expect.element(subItem).toBeVisible();

    subItem.element().dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
    await expect.poll(() => onSelect.mock.calls.length).toBe(1);
    expect(onSelect).toHaveBeenCalledWith('sub-item');
    await expect.element(screen.getByTestId('popup')).not.toBeInTheDocument();
  });

  it('ContextMenu: releasing mouse after >500ms inside a portaled submenu keeps the root menu open', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'context-submenu-hold' });
    const trigger = screen.getByTestId('ctx-trigger').element();

    trigger.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 }),
    );
    const subEmpty = screen.getByTestId('ctx-sub-empty');
    await expect.element(subEmpty).toBeVisible();

    // Legitimate component timer: ContextMenu's 500ms LONG_PRESS_DELAY threshold
    await new Promise((r) => setTimeout(r, 540));
    subEmpty.element().dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, button: 2, clientX: 120, clientY: 120 }),
    );

    await expect.element(screen.getByTestId('ctx-popup')).toBeVisible();
    await expect.element(screen.getByTestId('ctx-sub-popup')).toBeVisible();
  });

  it('Combobox: Trigger toggles popup closed on second click, and Clear clears value without closing open popup', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'combobox-controls' });
    const trigger = screen.getByTestId('cb-trigger');
    const clear = screen.getByTestId('cb-clear');
    const valueEl = screen.getByTestId('cb-value');

    // Open via Trigger
    await trigger.click();
    await expect.element(screen.getByTestId('cb-popup')).toBeVisible();

    // Clicking Clear while open clears value AND keeps popup open
    await clear.click();
    await expect.element(valueEl).toHaveTextContent('none');
    await expect.element(screen.getByTestId('cb-popup')).toBeVisible();

    // Clicking Trigger again toggles popup closed (must not bounce back open)
    await trigger.click();
    await expect.element(screen.getByTestId('cb-popup')).not.toBeInTheDocument();
  });

  it('Slider: thumbAlignment="edge" insets --position by half thumb width at min=0', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'slider-edge' });
    const thumb = screen.getByTestId('slider-thumb');

    // Control is 200px wide, thumb is 20px wide -> at value=0, half-thumb center is 10px = 5%
    await expect
      .poll(() => parseFloat(thumb.element().style.getPropertyValue('--position') || '0'))
      .toBeCloseTo(5, 0);
  });

  it('Select: alignItemWithTrigger sets data-side="none" and aligns selected item vertically with trigger', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'select-aligned' });
    const trigger = screen.getByTestId('select-trigger');

    await trigger.click();
    const positioner = screen.getByTestId('select-positioner');
    const dogText = screen.getByTestId('opt-dog-text');
    const valueEl = screen.getByTestId('select-value');

    await expect.element(positioner).toHaveAttribute('data-side', 'none');
    await expect.element(dogText).toBeVisible();

    await expect
      .poll(() => {
        const valRect = valueEl.element().getBoundingClientRect();
        const itemRect = dogText.element().getBoundingClientRect();
        const valCenter = valRect.top + valRect.height / 2;
        const itemCenter = itemRect.top + itemRect.height / 2;
        return Math.abs(valCenter - itemCenter);
      })
      .toBeLessThan(8);
  });
});
