import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Tabs } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { renderAndHydrate } from '../test/hydrate.js';
import TabsTestHost from './__fixtures__/TabsTestHost.svelte';

describe('<Tabs />', () => {
  describeConformance(Tabs.Root, () => ({
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  describeConformance(Tabs.List, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Tabs.Root,
    renderTag: 'div',
  }));

  describeConformance(Tabs.Panel, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: Tabs.Root,
    wrapperProps: { defaultValue: 'a' },
    componentProps: { value: 'a' },
    renderTag: 'div',
  }));

  it('switches tabs on click, wires aria-controls/aria-labelledby, and handles cancel()', async () => {
    const onValueChange = vi.fn();
    const { getByTestId, queryByTestId, unmount } = render(TabsTestHost, { onValueChange });

    const tab1 = getByTestId('tab-1');
    const tab2 = getByTestId('tab-2');
    const tab3 = getByTestId('tab-3');
    const panel1 = getByTestId('panel-1');

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(tab1).toHaveAttribute('data-active', '');
    expect(tab1).toHaveAttribute('aria-controls', panel1.id);
    expect(panel1).toHaveAttribute('aria-labelledby', tab1.id);
    expect(queryByTestId('panel-2')).toBeNull();

    // Disabled tab does not activate
    await fireEvent.click(tab3);
    expect(onValueChange).not.toHaveBeenCalled();

    // Clicking tab2 switches panels
    await fireEvent.click(tab2);
    expect(onValueChange).toHaveBeenCalledWith('tab2', expect.any(Object));
    expect(tab2).toHaveAttribute('aria-selected', 'true');
    expect(tab1).toHaveAttribute('aria-selected', 'false');
    expect(getByTestId('panel-2')).toBeInTheDocument();
    expect(queryByTestId('panel-1')).toBeNull();
    unmount();

    const r2 = render(TabsTestHost, {
      onValueChange: (_v: any, details: { cancel: () => void }) => details.cancel(),
    });
    await fireEvent.click(r2.getByTestId('tab-2'));
    expect(r2.getByTestId('tab-1')).toHaveAttribute('aria-selected', 'true');
  });

  it('supports arrow-key roving focus and activateOnFocus', async () => {
    const user = userEvent.setup();
    const { getByTestId } = render(TabsTestHost, { activateOnFocus: true });

    const tab1 = getByTestId('tab-1');
    const tab2 = getByTestId('tab-2');
    const tab3 = getByTestId('tab-3');

    tab1.focus();
    expect(tab1).toHaveFocus();

    await user.keyboard('[ArrowRight]');
    expect(tab2).toHaveFocus();
    expect(tab2).toHaveAttribute('aria-selected', 'true');

    // Disabled tab3 is focusable when disabled, but does not activate
    await user.keyboard('[ArrowRight]');
    expect(tab3).toHaveFocus();
    expect(tab2).toHaveAttribute('aria-selected', 'true');
  });

  it('hydrates Tabs.Indicator with renderBeforeHydration cleanly without warnings', async () => {
    const result = await renderAndHydrate({
      component: TabsTestHost,
      props: { renderBeforeHydration: true },
    });
    try {
      expect(result.ssrHtml).toContain('<script>');
      expect(result.container.querySelector('[role="tablist"]')).not.toBeNull();
    } finally {
      result.cleanup();
    }
  });
});
