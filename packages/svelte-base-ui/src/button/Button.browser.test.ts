import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { ButtonDataAttributes } from './index.js';
import ButtonUpstreamHost from './__fixtures__/ButtonUpstreamHost.svelte';

describe('<Button /> (browser)', () => {
  describe('prop: focusableWhenDisabled', () => {
    it('native button: allows hover handlers while blocking activation', async () => {
      const handleClick = vi.fn();
      const handleMouseMove = vi.fn();

      const screen = await render(ButtonUpstreamHost, {
        scenario: 'native-focusable-disabled-hover',
        onclick: handleClick,
        onmousemove: handleMouseMove,
      });

      const button = screen.getByRole('button');

      await expect.element(button).not.toHaveAttribute('disabled');
      await expect.element(button).toHaveAttribute(ButtonDataAttributes.disabled);
      await expect.element(button).toHaveAttribute('aria-disabled', 'true');

      await userEvent.hover(button);

      expect(handleMouseMove).toHaveBeenCalled();

      await userEvent.click(button, { force: true });

      expect(handleClick).toHaveBeenCalledTimes(0);
    });
  });
});
