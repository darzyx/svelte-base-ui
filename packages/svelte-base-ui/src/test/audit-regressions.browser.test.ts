import { describe, expect, it } from 'vitest';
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

    await expect
      .poll(() => parseFloat(popup.element().style.getPropertyValue('--popup-width') || '0'))
      .toBeGreaterThan(0);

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

  it('NavigationMenu: --popup-width grows when switching to wider content even with width: var(--popup-width)', async () => {
    const screen = await render(AuditRegressionsBrowserHost, { mode: 'nav-resize' });
    const narrowTrigger = screen.getByTestId('nav-trigger-narrow');
    const wideTrigger = screen.getByTestId('nav-trigger-wide');

    await narrowTrigger.click();
    const popup = screen.getByTestId('nav-popup');
    await expect.element(popup).toBeVisible();

    let narrowWidth = 0;
    await expect
      .poll(() => {
        narrowWidth = parseFloat(popup.element().style.getPropertyValue('--popup-width') || '0');
        return narrowWidth;
      })
      .toBeGreaterThanOrEqual(100);

    await wideTrigger.click();
    await expect.element(screen.getByTestId('nav-link-wide')).toBeVisible();

    await expect
      .poll(() => parseFloat(popup.element().style.getPropertyValue('--popup-width') || '0'))
      .toBeGreaterThan(narrowWidth + 150);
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
