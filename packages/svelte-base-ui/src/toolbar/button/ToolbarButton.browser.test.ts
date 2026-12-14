import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ToolbarButtonUpstreamHost from './__fixtures__/ToolbarButtonUpstreamHost.svelte';

describe('<Toolbar.Button /> (browser)', () => {
  describe('prop: disabled', () => {
    it('allows hover handlers while blocking activation', async () => {
      const handleClick = vi.fn();
      const handleMouseMove = vi.fn();

      const screen = await render(ToolbarButtonUpstreamHost, {
        scenario: 'disabled-hover',
        onclick: handleClick,
        onmousemove: handleMouseMove,
      });

      const button = screen.getByRole('button');

      await expect.element(button).not.toHaveAttribute('disabled');
      await expect.element(button).toHaveAttribute('data-disabled');
      await expect.element(button).toHaveAttribute('aria-disabled', 'true');

      await userEvent.hover(button);
      expect(handleMouseMove).toHaveBeenCalled();

      await userEvent.click(button, { force: true });
      expect(handleClick).toHaveBeenCalledTimes(0);
    });
  });

  describe('rendering other Base UI components', () => {
    describe('Toggle and ToggleGroup', () => {
      it('skips disabled direct ToggleGroup > Toggle children', async () => {
        const screen = await render(ToolbarButtonUpstreamHost, {
          scenario: 'toggle-direct-disabled',
        });

        const one = screen.getByTestId('one');
        const two = screen.getByTestId('two');
        const three = screen.getByTestId('three');

        await expect.element(two).toBeDisabled();

        await userEvent.keyboard('{Tab}');
        await expect.element(one).toHaveFocus();

        await userEvent.keyboard('{ArrowRight}');
        await expect.element(three).toHaveFocus();
        await expect.element(two).not.toHaveAttribute('tabindex', '0');
      });

      it('skips a direct Toggle that becomes disabled at runtime', async () => {
        const screen = await render(ToolbarButtonUpstreamHost, {
          scenario: 'toggle-direct-runtime-disabled',
          twoDisabled: false,
        });

        const one = screen.getByTestId('one');
        const three = screen.getByTestId('three');

        await userEvent.keyboard('{Tab}');
        await expect.element(one).toHaveFocus();

        await screen.rerender({
          scenario: 'toggle-direct-runtime-disabled',
          twoDisabled: true,
        });

        await userEvent.keyboard('{ArrowRight}');
        await expect.element(three).toHaveFocus();
      });
    });
  });
});
