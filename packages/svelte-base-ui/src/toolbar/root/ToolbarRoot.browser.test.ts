import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import rtlUserEvent from '@testing-library/user-event';
import type { TextDirection } from '../../direction-provider/index.js';
import type { Orientation } from '../../types/index.js';
import ToolbarRootUpstreamHost from './__fixtures__/ToolbarRootUpstreamHost.svelte';

describe('<Toolbar.Root /> (browser)', () => {
  describe('keyboard navigation', () => {
    it.each<{
      direction: TextDirection;
      orientation: Orientation;
      nextKey: string;
      prevKey: string;
    }>([
      { direction: 'ltr', orientation: 'horizontal', nextKey: 'ArrowRight', prevKey: 'ArrowLeft' },
      { direction: 'ltr', orientation: 'vertical', nextKey: 'ArrowDown', prevKey: 'ArrowUp' },
      { direction: 'rtl', orientation: 'horizontal', nextKey: 'ArrowLeft', prevKey: 'ArrowRight' },
      { direction: 'rtl', orientation: 'vertical', nextKey: 'ArrowDown', prevKey: 'ArrowUp' },
    ])(
      '$direction, orientation: $orientation',
      async ({ direction, orientation, nextKey, prevKey }) => {
        const screen = await render(ToolbarRootUpstreamHost, {
          scenario: 'keyboard-nav',
          direction,
          orientation,
        });

        const [button1, groupedButton1, groupedButton2] = screen.getByRole('button').all();
        const link = screen.getByText('Link');
        const input = screen.getByRole('textbox');

        await userEvent.keyboard('{Tab}');
        await expect.element(button1).toHaveFocus();

        await userEvent.keyboard(`{${nextKey}}`);
        await expect.element(link).toHaveFocus();

        await userEvent.keyboard(`{${nextKey}}`);
        await expect.element(groupedButton1).toHaveFocus();

        await userEvent.keyboard(`{${nextKey}}`);
        await expect.element(groupedButton2).toHaveFocus();

        await userEvent.keyboard(`{${nextKey}}`);
        await expect.element(input).toHaveFocus();

        // loop to the beginning
        await userEvent.keyboard(`{${nextKey}}`);
        await expect.element(button1).toHaveFocus();

        await userEvent.keyboard(`{${prevKey}}`);
        await expect.element(input).toHaveFocus();

        await userEvent.keyboard(`{${prevKey}}`);
        await expect.element(groupedButton2).toHaveFocus();
      },
    );

    it('does not wrap focus when loopFocus is false', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'no-loop',
      });
      const first = screen.getByTestId('first');
      const last = screen.getByTestId('last');

      await userEvent.keyboard('{Tab}');
      await expect.element(first).toHaveFocus();

      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(first).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(last).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(last).toHaveFocus();
    });
  });

  describe('prop: focusableWhenDisabled', () => {
    async function expectFocusedWhenDisabled(locator: any) {
      await expect.element(locator).toHaveAttribute('data-disabled');
      await expect.element(locator).toHaveAttribute('aria-disabled', 'true');
      await expect.element(locator).toHaveFocus();
    }

    it('toolbar items can be focused when disabled by default', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'focusable-default',
      });

      const input = screen.getByRole('textbox');
      const buttons = screen.getByRole('button').all();
      for (const item of [input, ...buttons]) {
        await expect.element(item).not.toHaveAttribute('disabled');
      }

      const [button1, groupedButton1, groupedButton2] = buttons;

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expectFocusedWhenDisabled(groupedButton1);

      await userEvent.keyboard('{ArrowRight}');
      await expectFocusedWhenDisabled(groupedButton2);

      await userEvent.keyboard('{ArrowRight}');
      await expectFocusedWhenDisabled(input);

      // loop to the beginning
      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button1).toHaveAttribute('tabindex', '0');

      await userEvent.keyboard('{ArrowLeft}');
      await expectFocusedWhenDisabled(input);

      await userEvent.keyboard('{ArrowLeft}');
      await expectFocusedWhenDisabled(groupedButton2);
    });

    it('toolbar items can individually disable focusableWhenDisabled', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'focusable-individual',
      });

      const input = screen.getByRole('textbox');
      const buttons = screen.getByRole('button').all();
      const [button1, groupedButton1, groupedButton2] = buttons;

      await expect.element(input).not.toHaveAttribute('disabled');
      await expect.element(button1).not.toHaveAttribute('disabled');
      await expect.element(groupedButton1).not.toHaveAttribute('disabled');
      await expect.element(groupedButton2).toHaveAttribute('disabled');

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expectFocusedWhenDisabled(groupedButton1);

      await userEvent.keyboard('{ArrowRight}');
      await expectFocusedWhenDisabled(input);

      // loop to the beginning
      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button1).toHaveAttribute('tabindex', '0');

      await userEvent.keyboard('{ArrowLeft}');
      await expectFocusedWhenDisabled(input);

      await userEvent.keyboard('{ArrowLeft}');
      await expectFocusedWhenDisabled(groupedButton1);
    });

    it('moves the initial tab stop off a disabled, non-focusable first item', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'focusable-first-disabled',
      });

      const [button1, button2, button3] = screen.getByRole('button').all();
      await expect.element(button1).toHaveAttribute('disabled');
      await expect.element(button1).not.toHaveAttribute('tabindex', '0');
      await expect.element(button2).toHaveAttribute('tabindex', '0');

      await userEvent.keyboard('{Tab}');
      await expect.element(button2).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button3).toHaveFocus();

      // looping back skips the disabled first item
      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button2).toHaveFocus();
    });

    it('keeps an enabled item with focusableWhenDisabled={false} navigable', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'focusable-enabled-false',
      });

      const [button1, button2, button3] = screen.getByRole('button').all();
      await expect.element(button2).not.toHaveAttribute('disabled');

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button2).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(button3).toHaveFocus();
    });

    it('skips a disabled Toolbar.Input with focusableWhenDisabled={false}', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'focusable-skip-input',
      });

      const [button1, button2] = screen.getByRole('button').all();
      const input = screen.getByRole('textbox');

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(input).not.toHaveFocus();
      await expect.element(button2).toHaveFocus();
    });
  });

  describe('tab stop and portaled children', () => {
    it.each([
      { name: 'in a mount effect', scenario: 'focus-mount-effect' as const },
      { name: 'with autofocus', scenario: 'focus-autofocus' as const },
    ])('keeps the tab stop on an item focused $name', async ({ scenario }) => {
      const screen = await render(ToolbarRootUpstreamHost, { scenario });

      const second = screen.getByRole('button', { name: 'Second' });
      await expect.element(second).toHaveFocus();
      await expect.element(second).toHaveAttribute('tabindex', '0');

      // Svelte's `autofocus` helper focuses in a microtask while leaving the native
      // `autofocus` attribute set; clear it once initial focus is verified so WebKit's
      // deferred HTML autofocus flush cannot steal focus back from `Before` mid-Tab.
      (second.element() as HTMLButtonElement).autofocus = false;

      const user = rtlUserEvent.setup();
      const before = screen.getByRole('button', { name: 'Before' });
      (before.element() as HTMLElement).focus();
      await expect.element(before).toHaveFocus();
      await user.keyboard('[Tab]');
      await expect.element(second).toHaveFocus();
    });

    it('moves the tab stop to an item that mounts later with autofocus', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'focus-late-autofocus',
        showSecond: false,
      });

      const first = screen.getByRole('button', { name: 'First' });
      await expect.element(first).toHaveAttribute('tabindex', '0');

      await screen.rerender({
        scenario: 'focus-late-autofocus',
        showSecond: true,
      });

      const second = screen.getByRole('button', { name: 'Second' });
      await expect.element(second).toHaveFocus();
      await expect.element(second).toHaveAttribute('tabindex', '0');
      await expect.element(first).toHaveAttribute('tabindex', '-1');

      (second.element() as HTMLButtonElement).autofocus = false;

      const user = rtlUserEvent.setup();
      const before = screen.getByRole('button', { name: 'Before' });
      (before.element() as HTMLElement).focus();
      await expect.element(before).toHaveFocus();
      await user.keyboard('[Tab]');
      await expect.element(second).toHaveFocus();
    });

    it('ignores focus and arrow keys from children portaled outside the toolbar', async () => {
      const screen = await render(ToolbarRootUpstreamHost, {
        scenario: 'portaled-popup',
      });

      const item2 = screen.getByTestId('item-2');
      const input = screen.getByTestId('portaled').element() as HTMLInputElement;
      input.focus();
      input.setSelectionRange(2, 2);

      expect(input.selectionStart).toBe(2);

      await userEvent.keyboard('{ArrowRight}');

      await expect.element(screen.getByTestId('portaled')).toHaveFocus();
      await expect.element(item2).toHaveAttribute('tabindex', '-1');
    });
  });
});
