import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { describeConformance } from '../../test/describeConformance.js';
import { ListboxPreview as Listbox } from '../index.js';
import ListboxRootWrapper from '../__fixtures__/ListboxRootWrapper.svelte';
import ListboxListHost from '../__fixtures__/ListboxListHost.svelte';

describe('<Listbox.List />', () => {
  describeConformance(Listbox.List, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ListboxRootWrapper,
  }));

  describe('ARIA attributes', () => {
    it.each([
      { name: 'multiple selection', multiple: true as const, expected: 'true' },
      { name: 'opt-in selection', multiple: 'opt-in' as const, expected: 'true' },
      { name: 'single selection', multiple: false as const, expected: null },
    ])('sets aria-multiselectable to $expected with $name', ({ multiple, expected }) => {
      render(ListboxListHost, { mode: 'aria', multiple });
      expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe(expected);
    });

    it.each([
      { name: 'enabled', disabled: false, expected: null },
      { name: 'disabled', disabled: true, expected: 'true' },
    ])('sets aria-disabled to $expected when the listbox is $name', ({ disabled, expected }) => {
      render(ListboxListHost, { mode: 'aria', disabled });
      expect(screen.getByRole('listbox').getAttribute('aria-disabled')).toBe(expected);
    });

    it.each([
      { name: 'vertical by default', orientation: undefined, expected: 'vertical' },
      { name: 'horizontal', orientation: 'horizontal' as const, expected: 'horizontal' },
    ])('sets aria-orientation to $name', ({ orientation, expected }) => {
      render(ListboxListHost, { mode: 'aria', orientation });
      expect(screen.getByRole('listbox')).toHaveAttribute('aria-orientation', expected);
    });
  });

  describe('key presses from content inside the list', () => {
    it('moves focus to the matching item when typing in an input inside the list', async () => {
      const user = userEvent.setup();
      render(ListboxListHost, { mode: 'inputInside' });
      screen.getByRole('textbox', { name: 'Rename' }).focus();

      await user.keyboard('b');

      expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
    });

    it('leaves typing in a portaled input to the input', async () => {
      const user = userEvent.setup();
      render(ListboxListHost, { mode: 'portaledInput' });
      const textbox = screen.getByRole('textbox', { name: 'Rename' });
      textbox.focus();

      await user.keyboard('b');

      expect(textbox).toHaveFocus();
      expect(textbox).toHaveValue('b');
    });
  });

  describe('focus on the list element', () => {
    // JSDOM has no `scrollIntoView`, so the item gets one to record the calls.
    function spyOnScrollIntoView(element: HTMLElement) {
      const scrollIntoView = vi.fn();
      element.scrollIntoView = scrollIntoView;
      return scrollIntoView;
    }

    it.each([
      { name: 'the selected item', defaultValue: 'c', expected: 'c' },
      { name: 'the first item when nothing is selected', defaultValue: undefined, expected: 'a' },
    ])(
      'passes focus to $name and scrolls to it when focus comes from elsewhere',
      ({ defaultValue, expected }) => {
        render(ListboxListHost, { mode: 'basic', defaultValue });
        const list = screen.getByRole('listbox');
        const item = screen.getByRole('option', { name: expected });
        const scrollSpy = spyOnScrollIntoView(item);

        flushSync(() => list.focus());

        expect(item).toHaveFocus();
        expect(scrollSpy).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      },
    );

    it.each([
      { name: 'the pointer was released', end: (list: HTMLElement) => fireEvent.pointerUp(list) },
      {
        name: 'the press was canceled',
        end: (list: HTMLElement) => fireEvent.pointerCancel(list),
      },
      {
        name: 'a key was pressed',
        end: () => fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Shift' }),
      },
      { name: 'focus left the list', end: (list: HTMLElement) => fireEvent.blur(list) },
    ])(
      'scrolls to the tab stop when the list receives focus after a press and $name',
      ({ end }) => {
        render(ListboxListHost, { mode: 'basic', defaultValue: 'a' });
        const list = screen.getByRole('listbox');
        const itemA = screen.getByRole('option', { name: 'a' });
        flushSync(() => itemA.focus());
        const scrollSpy = spyOnScrollIntoView(itemA);

        fireEvent.pointerDown(list);
        end(list);
        flushSync(() => list.focus());

        expect(scrollSpy).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      },
    );

    it.each([
      { name: 'the first item', defaultValue: undefined, expected: 'a' },
      { name: 'the selected item', defaultValue: 'c', expected: 'c' },
    ])(
      'moves focus to $name when focused during mount before items register',
      ({ defaultValue, expected }) => {
        render(ListboxListHost, { mode: 'focusOnMount', defaultValue });

        const item = screen.getByRole('option', { name: expected });
        expect(item).toHaveFocus();
        expect(item).toHaveAttribute('data-highlighted');
      },
    );

    it('moves focus to the tab stop when items mount into a focused empty list', async () => {
      const { rerender } = render(ListboxListHost, { mode: 'dynamicNames', names: [] });
      const list = screen.getByRole('listbox');
      flushSync(() => list.focus());
      expect(list).toHaveFocus();

      await rerender({ mode: 'dynamicNames', names: ['a', 'b'] });

      const itemB = screen.getByRole('option', { name: 'b' });
      expect(itemB).toHaveFocus();
      expect(itemB).toHaveAttribute('data-highlighted');
    });

    it('does not steal focus when items mount after focus left an empty list', async () => {
      const { rerender } = render(ListboxListHost, { mode: 'dynamicNamesWithOutside', names: [] });
      const list = screen.getByRole('listbox');
      const outside = screen.getByRole('button', { name: 'Outside' });
      flushSync(() => list.focus());
      expect(list).toHaveFocus();
      flushSync(() => outside.focus());
      expect(outside).toHaveFocus();

      await rerender({ mode: 'dynamicNamesWithOutside', names: ['a', 'b'] });

      expect(outside).toHaveFocus();
      expect(screen.getByRole('option', { name: 'a' })).not.toHaveAttribute('data-highlighted');
    });
  });

  describe('a custom onkeydown handler', () => {
    it.each([
      { name: 'onkeydown prop', key: ' ', useRenderKeyDown: false },
      { name: 'onkeydown prop', key: 'Enter', useRenderKeyDown: false },
      { name: 'render snippet onkeydown', key: ' ', useRenderKeyDown: true },
      { name: 'render snippet onkeydown', key: 'Enter', useRenderKeyDown: true },
    ])(
      'activates the focused item on $key when the list has $name',
      async ({ key, useRenderKeyDown }) => {
        const user = userEvent.setup();
        const handleKeyDown = vi.fn();
        render(ListboxListHost, {
          mode: 'customKeyDown',
          onListKeyDown: handleKeyDown,
          useRenderKeyDown,
        });

        const itemA = screen.getByRole('option', { name: 'a' });
        const itemB = screen.getByRole('option', { name: 'b' });
        flushSync(() => itemA.focus());
        expect(itemA).not.toHaveAttribute('data-selected');
        fireEvent.mouseMove(itemB, { movementX: 1 });
        await user.keyboard(key === 'Enter' ? '{Enter}' : ' ');

        expect(handleKeyDown).toHaveBeenCalledTimes(1);
        expect(itemA).toHaveAttribute('data-highlighted');
        expect(itemA).toHaveAttribute('data-selected');
      },
    );
  });
});
