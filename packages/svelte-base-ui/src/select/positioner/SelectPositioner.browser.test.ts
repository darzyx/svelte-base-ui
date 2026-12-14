import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import SelectPositionerHost from '../__fixtures__/SelectPositionerHost.svelte';

describe('<Select.Positioner /> browser', () => {
  describe('kept-mounted positioner', () => {
    it('does not retain stale coordinates while closed', async () => {
      const screen = await render(SelectPositionerHost, { mode: 'kept-mounted' });

      await vi.waitFor(() => {
        const positioner = screen.getByTestId('positioner').element() as HTMLElement;
        expect(positioner.style.transform).not.toBe('');
      });

      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() => {
        const closedPositioner = document.querySelector<HTMLElement>('[data-testid="positioner"]');
        expect(closedPositioner).not.toBeNull();
        expect(closedPositioner!.hidden).toBe(true);
      });

      await vi.waitFor(() => {
        const closedPositioner = document.querySelector<HTMLElement>('[data-testid="positioner"]')!;
        expect(closedPositioner.style.position).toBe('fixed');
        expect(closedPositioner.style.transform).toBe('');
        expect(closedPositioner.style.top).toBe('0px');
        expect(closedPositioner.style.left).toBe('0px');
      });
    });
  });
});
