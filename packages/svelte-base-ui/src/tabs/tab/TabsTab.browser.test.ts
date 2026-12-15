import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TabsTabUpstreamHost from './__fixtures__/TabsTabUpstreamHost.svelte';

describe('<Tabs.Tab /> (browser)', () => {
  describe('state', () => {
    it('exposes tab activation direction through the render prop', async () => {
      const tabRenderMock = vi.fn();

      const screen = await render(TabsTabUpstreamHost, {
        mode: 'render-state',
        value: 0,
        onTabRender: tabRenderMock,
      });

      await expect.element(screen.getByRole('tab', { name: 'Tab 0' })).toBeVisible();
      await Promise.resolve();
      tabRenderMock.mockClear();

      await screen.rerender({
        mode: 'render-state',
        value: 1,
        onTabRender: tabRenderMock,
      });

      await expect
        .poll(() =>
          tabRenderMock.mock.calls.some(
            ([state]) =>
              state.value === 1 &&
              state.active === true &&
              state.tabActivationDirection === 'right',
          ),
        )
        .toBe(true);
    });
  });
});
