import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Tier4Host from './__fixtures__/Tier4Host.svelte';

describe('Tier 4 (browser: Slider & ScrollArea)', () => {
  it('ScrollArea detects overflow, sets CSS custom properties, and updates overflow edges on scroll', async () => {
    const screen = await render(Tier4Host, { mode: 'scroll-area' });

    const root = screen.getByTestId('sa-root').element() as HTMLElement;
    const viewport = screen.getByTestId('sa-viewport').element() as HTMLElement;

    await vi.waitFor(() => {
      expect(root).toHaveAttribute('data-has-overflow-y');
      expect(root).toHaveAttribute('data-has-overflow-x');
      expect(root).toHaveAttribute('data-overflow-y-end');
      expect(root).not.toHaveAttribute('data-overflow-y-start');
    });

    viewport.scrollTop = 100;
    viewport.dispatchEvent(new Event('scroll'));

    await vi.waitFor(() => {
      expect(root).toHaveAttribute('data-overflow-y-start');
      expect(viewport.style.getPropertyValue('--scroll-area-overflow-y-start')).toBe('100px');
    });
  });
});
