import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Tabs } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import TabsPanelUpstreamHost from './__fixtures__/TabsPanelUpstreamHost.svelte';

describe('<Tabs.Panel />', () => {
  describeConformance(Tabs.Panel, () => ({
    wrapper: Tabs.Root,
    componentProps: { value: '1', keepMounted: true },
    refInstanceof: window.HTMLDivElement,
    renderTag: 'div',
  }));

  it('throws a descriptive error when rendered outside <Tabs.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(TabsPanelUpstreamHost, { mode: 'outside' })).toThrow(
        'Base UI: TabsRootContext is missing. Tabs parts must be placed within <Tabs.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('panels sharing a value', () => {
    it('keeps the surviving registration when a shadowed panel unmounts', async () => {
      const user = userEvent.setup();
      render(TabsPanelUpstreamHost, { mode: 'shared-value' });
      await tick();

      const tabB = screen.getAllByRole('tab')[1];
      const owner = screen.getByTestId('owner');

      // The last panel to register owns the value.
      expect(tabB).toHaveAttribute('aria-controls', owner.id);

      await user.click(screen.getByRole('button', { name: 'unmount shadowed' }));

      expect(screen.queryByTestId('shadowed')).toBe(null);
      expect(tabB).toHaveAttribute('aria-controls', owner.id);
    });
  });

  it('sets the panel index data attribute', async () => {
    render(TabsPanelUpstreamHost, { mode: 'index' });
    await tick();

    expect(screen.getByTestId('panel')).toHaveAttribute('data-index', '0');
  });
});
