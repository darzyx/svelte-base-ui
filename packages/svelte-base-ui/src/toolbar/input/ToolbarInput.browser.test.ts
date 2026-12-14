import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import type { Orientation } from '../../types/index.js';
import {
  ARROW_DOWN,
  ARROW_LEFT,
  ARROW_RIGHT,
  ARROW_UP,
} from '../../internals/composite/composite.js';
import ToolbarInputUpstreamHost from './__fixtures__/ToolbarInputUpstreamHost.svelte';

describe('<Toolbar.Input /> (browser)', () => {
  describe('keyboard navigation', () => {
    it('respects caret and selection boundaries in horizontal ltr toolbars', async () => {
      const screen = await render(ToolbarInputUpstreamHost, {
        scenario: 'caret-horizontal',
        direction: 'ltr',
      });

      const inputLocator = screen.getByRole('textbox');
      const input = inputLocator.element() as HTMLInputElement;
      const before = screen.getByTestId('before');
      const after = screen.getByTestId('after');

      await userEvent.keyboard('{Tab}');
      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      await expect.element(inputLocator).toHaveFocus();

      input.setSelectionRange(1, 3);
      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      await expect.element(inputLocator).toHaveFocus();

      input.setSelectionRange(2, 2);
      await userEvent.keyboard(`{Shift>}{${ARROW_RIGHT}}{/Shift}`);
      await expect.element(inputLocator).toHaveFocus();

      input.setSelectionRange(input.value.length, input.value.length);
      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      await expect.element(after).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_LEFT}}`);
      await expect.element(inputLocator).toHaveFocus();
      input.setSelectionRange(0, 0);
      await userEvent.keyboard(`{${ARROW_LEFT}}`);
      await expect.element(before).toHaveFocus();
    });

    it('respects caret and selection boundaries in horizontal rtl toolbars', async () => {
      const screen = await render(ToolbarInputUpstreamHost, {
        scenario: 'caret-horizontal',
        direction: 'rtl',
      });

      const inputLocator = screen.getByRole('textbox');
      const input = inputLocator.element() as HTMLInputElement;
      const before = screen.getByTestId('before');
      const after = screen.getByTestId('after');

      await userEvent.keyboard('{Tab}');
      await userEvent.keyboard(`{${ARROW_LEFT}}`);
      await expect.element(inputLocator).toHaveFocus();

      input.setSelectionRange(1, 3);
      await userEvent.keyboard(`{${ARROW_LEFT}}`);
      await expect.element(inputLocator).toHaveFocus();

      input.setSelectionRange(2, 2);
      await userEvent.keyboard(`{Shift>}{${ARROW_LEFT}}{/Shift}`);
      await expect.element(inputLocator).toHaveFocus();

      input.setSelectionRange(input.value.length, input.value.length);
      await userEvent.keyboard(`{${ARROW_LEFT}}`);
      expect(document.activeElement).toBe(after.element());

      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      expect(document.activeElement).toBe(input);
      input.setSelectionRange(0, 0);
      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      expect(document.activeElement).toBe(before.element());
    });

    it.each<{ orientation: Orientation; nextKey: string; prevKey: string }>([
      { orientation: 'horizontal', nextKey: ARROW_RIGHT, prevKey: ARROW_LEFT },
      { orientation: 'vertical', nextKey: ARROW_DOWN, prevKey: ARROW_UP },
    ])('orientation: $orientation', async ({ orientation, nextKey, prevKey }) => {
      const screen = await render(ToolbarInputUpstreamHost, {
        scenario: 'orientation-nav',
        orientation,
      });

      const inputLocator = screen.getByRole('textbox');
      const input = inputLocator.element() as HTMLInputElement;
      const [button1, button2] = screen.getByRole('button').all();

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard(`{${nextKey}}`);
      await expect.element(inputLocator).toHaveFocus();

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(4);

      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      await userEvent.keyboard(`{${nextKey}}`);

      await expect.element(button2).toHaveFocus();

      await userEvent.keyboard(`{${prevKey}}`);
      await expect.element(inputLocator).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_LEFT}}`);
      await userEvent.keyboard(`{${prevKey}}`);

      await expect.element(button1).toHaveFocus();
    });
  });

  describe('disabled', () => {
    it('does not trap keyboard focus when disabled', async () => {
      const screen = await render(ToolbarInputUpstreamHost, {
        scenario: 'disabled-tab',
      });

      const button = screen.getByTestId('button');
      const input = screen.getByRole('textbox');
      const after = screen.getByTestId('after');

      await userEvent.keyboard('{Tab}');
      await expect.element(button).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_RIGHT}}`);
      await expect.element(input).toHaveFocus();

      await userEvent.keyboard('{Tab}');
      await expect.element(after).toHaveFocus();

      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await expect.element(input).toHaveFocus();
    });

    it('does not block vertical roving focus when disabled', async () => {
      const screen = await render(ToolbarInputUpstreamHost, {
        scenario: 'disabled-vertical',
      });

      const input = screen.getByRole('textbox');
      const button1 = screen.getByTestId('button1');
      const button2 = screen.getByTestId('button2');

      await userEvent.keyboard('{Tab}');
      await expect.element(button1).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_DOWN}}`);
      await expect.element(input).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_DOWN}}`);
      await expect.element(button2).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_UP}}`);
      await expect.element(input).toHaveFocus();

      await userEvent.keyboard(`{${ARROW_UP}}`);
      await expect.element(button1).toHaveFocus();
    });
  });
});
