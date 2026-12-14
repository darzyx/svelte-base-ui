import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PopoverTestHost from './__fixtures__/PopoverTestHost.svelte';

describe('<Popover /> spike (browser)', () => {
  it('computes Floating UI position + CSS variables and preserves them alongside reactive user style', async () => {
    const screen = await render(PopoverTestHost, { positionerZIndex: 42 });

    await screen.getByTestId('trigger').click();

    await vi.waitFor(() => {
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      expect(positioner.style.getPropertyValue('--anchor-width')).toBe('120px');
      expect(positioner.style.getPropertyValue('--anchor-height')).toBe('40px');
      expect(positioner.style.transform).toContain('translate3d(');
      expect(positioner.style.zIndex).toBe('42');
    });

    // Update reactive user style prop and verify Floating UI positioning is NOT clobbered!
    await screen.rerender({ positionerZIndex: 99 });

    await vi.waitFor(() => {
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      expect(positioner.style.zIndex).toBe('99');
      expect(positioner.style.getPropertyValue('--anchor-width')).toBe('120px');
      expect(positioner.style.transform).toContain('translate3d(');
    });
  });
});
