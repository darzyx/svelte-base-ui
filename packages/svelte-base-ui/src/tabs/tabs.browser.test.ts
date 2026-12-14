import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TabsTestHost from './__fixtures__/TabsTestHost.svelte';

describe('<Tabs /> (real browser)', () => {
  it('measures active tab geometry for Tabs.Indicator CSS custom properties and activation direction', async () => {
    const screen = await render(TabsTestHost);
    const root = screen.getByTestId('tabs-root');
    const tab1 = screen.getByTestId('tab-1');
    const tab2 = screen.getByTestId('tab-2');
    const indicator = screen.getByTestId('indicator');

    await expect.element(tab1).toHaveAttribute('aria-selected', 'true');
    const indicatorEl = indicator.element() as HTMLElement;

    await expect.poll(() => indicatorEl.style.getPropertyValue('--active-tab-width')).toBe('80px');
    await expect.poll(() => indicatorEl.style.getPropertyValue('--active-tab-left')).toBe('0px');
    expect(indicatorEl.hidden).toBe(false);

    await tab2.click();
    await expect.element(tab2).toHaveAttribute('aria-selected', 'true');
    await expect.element(root).toHaveAttribute('data-activation-direction', 'right');
    await expect.poll(() => indicatorEl.style.getPropertyValue('--active-tab-width')).toBe('100px');
    await expect.poll(() => indicatorEl.style.getPropertyValue('--active-tab-left')).toBe('80px');

    await tab1.click();
    await expect.element(root).toHaveAttribute('data-activation-direction', 'left');
  });
});
