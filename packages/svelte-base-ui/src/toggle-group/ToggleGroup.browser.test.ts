import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import type { TextDirection } from '../direction-provider/index.js';
import type { Orientation } from '../types/index.js';
import ToggleGroupUpstreamHost from './__fixtures__/ToggleGroupUpstreamHost.svelte';

describe('<ToggleGroup /> (browser)', () => {
  describe('uncontrolled', () => {
    it('pressed state', async () => {
      const screen = await render(ToggleGroupUpstreamHost, {
        scenario: 'basic-two',
      });

      const buttons = screen.getByRole('button').all();
      const [button1, button2] = buttons;

      await expect.element(button1).toHaveAttribute('aria-pressed', 'false');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'false');

      await userEvent.click(button1);

      await expect.element(button1).toHaveAttribute('aria-pressed', 'true');
      await expect.element(button1).toHaveAttribute('data-pressed');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'false');

      await userEvent.click(button2);

      await expect.element(button2).toHaveAttribute('aria-pressed', 'true');
      await expect.element(button2).toHaveAttribute('data-pressed');
      await expect.element(button1).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('prop: multiple transitions', () => {
    it.each([
      ['standalone', false],
      ['nested in Toolbar.Group', true],
    ] as const)('preserves selection and roving focus when %s', async (_label, inToolbar) => {
      const screen = await render(ToggleGroupUpstreamHost, {
        scenario: 'multiple-transitions',
        multiple: false,
        inToolbar,
      });

      const group = screen.getByTestId('toggle-group');
      const [button1, button2] = screen.getByRole('button').all();

      await expect.element(group).not.toHaveAttribute('data-multiple');
      await expect.element(button1).toHaveAttribute('aria-pressed', 'true');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'false');

      await userEvent.keyboard('{Tab}{ArrowRight}');
      await expect.element(button2).toHaveFocus();

      await userEvent.click(button2);
      await expect.element(button1).toHaveAttribute('aria-pressed', 'false');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'true');

      await screen.rerender({
        scenario: 'multiple-transitions',
        multiple: true,
        inToolbar,
      });
      await expect.element(group).toHaveAttribute('data-multiple');

      await userEvent.click(button1);
      await expect.element(button1).toHaveAttribute('aria-pressed', 'true');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'true');

      await userEvent.click(button2);
      await expect.element(button1).toHaveAttribute('aria-pressed', 'true');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'false');

      await screen.rerender({
        scenario: 'multiple-transitions',
        multiple: false,
        inToolbar,
      });
      await expect.element(group).not.toHaveAttribute('data-multiple');

      await userEvent.click(button2);
      await expect.element(button1).toHaveAttribute('aria-pressed', 'false');
      await expect.element(button2).toHaveAttribute('aria-pressed', 'true');

      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(button1).toHaveFocus();
    });
  });

  describe('keyboard interactions', () => {
    const arrowKeyCases: Array<{
      direction: TextDirection;
      orientation: Orientation;
      nextKey: string;
      prevKey: string;
      ignoredNextKey: string;
      ignoredPrevKey: string;
    }> = [
      {
        direction: 'ltr',
        orientation: 'horizontal',
        nextKey: 'ArrowRight',
        prevKey: 'ArrowLeft',
        ignoredNextKey: 'ArrowDown',
        ignoredPrevKey: 'ArrowUp',
      },
      {
        direction: 'ltr',
        orientation: 'vertical',
        nextKey: 'ArrowDown',
        prevKey: 'ArrowUp',
        ignoredNextKey: 'ArrowRight',
        ignoredPrevKey: 'ArrowLeft',
      },
      {
        direction: 'rtl',
        orientation: 'horizontal',
        nextKey: 'ArrowLeft',
        prevKey: 'ArrowRight',
        ignoredNextKey: 'ArrowDown',
        ignoredPrevKey: 'ArrowUp',
      },
      {
        direction: 'rtl',
        orientation: 'vertical',
        nextKey: 'ArrowDown',
        prevKey: 'ArrowUp',
        ignoredNextKey: 'ArrowLeft',
        ignoredPrevKey: 'ArrowRight',
      },
    ];

    it.each(arrowKeyCases)(
      '$direction, orientation: $orientation moves focus with arrow keys',
      async ({ direction, orientation, nextKey, prevKey, ignoredNextKey, ignoredPrevKey }) => {
        const screen = await render(ToggleGroupUpstreamHost, {
          scenario: 'direction-three',
          direction,
          orientation,
        });

        const [button1, button2, button3] = screen.getByRole('button').all();

        await userEvent.keyboard('{Tab}');

        await expect.element(button1).toHaveAttribute('tabindex', '0');
        await expect.element(button1).toHaveFocus();

        await userEvent.keyboard(`{${nextKey}}`);

        await expect.element(button2).toHaveAttribute('tabindex', '0');
        await expect.element(button2).toHaveFocus();

        await userEvent.keyboard(`{${nextKey}}`);

        await expect.element(button3).toHaveAttribute('tabindex', '0');
        await expect.element(button3).toHaveFocus();

        // loop to the beginning
        await userEvent.keyboard(`{${nextKey}}`);

        await expect.element(button1).toHaveAttribute('tabindex', '0');
        await expect.element(button1).toHaveFocus();

        await userEvent.keyboard(`{${prevKey}}`);

        await expect.element(button3).toHaveAttribute('tabindex', '0');
        await expect.element(button3).toHaveFocus();

        await userEvent.keyboard(`{${prevKey}}`);

        await expect.element(button2).toHaveAttribute('tabindex', '0');
        await expect.element(button2).toHaveFocus();

        // keys from the other axis should not move focus
        await userEvent.keyboard(`{${ignoredNextKey}}`);

        await expect.element(button2).toHaveAttribute('tabindex', '0');
        await expect.element(button2).toHaveFocus();

        await userEvent.keyboard(`{${ignoredPrevKey}}`);

        await expect.element(button2).toHaveAttribute('tabindex', '0');
        await expect.element(button2).toHaveFocus();
      },
    );

    it('Home key moves focus to the first item', async () => {
      const screen = await render(ToggleGroupUpstreamHost, {
        scenario: 'basic-three',
      });

      const [button1, button2, button3] = screen.getByRole('button').all();

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      await expect.element(button3).toHaveFocus();

      await userEvent.keyboard('{Home}');
      await expect.element(button1).toHaveAttribute('tabindex', '0');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button2).toHaveFocus();

      await userEvent.keyboard('{Home}');
      await expect.element(button1).toHaveAttribute('tabindex', '0');
      await expect.element(button1).toHaveFocus();
    });

    it('End key moves focus to the last item', async () => {
      const screen = await render(ToggleGroupUpstreamHost, {
        scenario: 'basic-three',
      });

      const [button1, button2, button3] = screen.getByRole('button').all();

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{End}');
      await expect.element(button3).toHaveAttribute('tabindex', '0');
      await expect.element(button3).toHaveFocus();

      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(button2).toHaveFocus();

      await userEvent.keyboard('{End}');
      await expect.element(button3).toHaveAttribute('tabindex', '0');
      await expect.element(button3).toHaveFocus();
    });

    it.each([{ key: 'Enter' }, { key: ' ' }])(
      'key: $key toggles the pressed state',
      async ({ key }) => {
        const screen = await render(ToggleGroupUpstreamHost, {
          scenario: 'basic-two',
        });

        const [button1] = screen.getByRole('button').all();

        await expect.element(button1).toHaveAttribute('aria-pressed', 'false');

        (button1.element() as HTMLElement).focus();
        flushSync();

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        await expect.element(button1).toHaveAttribute('aria-pressed', 'true');

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        await expect.element(button1).toHaveAttribute('aria-pressed', 'false');
      },
    );
  });

  describe('prop: onValueChange', () => {
    it.each([{ key: 'Enter' }, { key: ' ' }])(
      'fires when the $key is pressed',
      async ({ key }) => {
        const onValueChange = vi.fn();

        const screen = await render(ToggleGroupUpstreamHost, {
          scenario: 'basic-two',
          onValueChange,
        });

        const [button1, button2] = screen.getByRole('button').all();

        expect(onValueChange.mock.calls.length).toBe(0);

        (button1.element() as HTMLElement).focus();
        flushSync();

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        expect(onValueChange.mock.calls.length).toBe(1);
        expect(onValueChange.mock.calls[0][0]).toEqual(['one']);

        (button2.element() as HTMLElement).focus();
        flushSync();

        await userEvent.keyboard(key === ' ' ? ' ' : `{${key}}`);

        expect(onValueChange.mock.calls.length).toBe(2);
        expect(onValueChange.mock.calls[1][0]).toEqual(['two']);
      },
    );
  });
});
