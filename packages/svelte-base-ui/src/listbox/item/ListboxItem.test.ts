import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { describeConformance } from '../../test/describeConformance.js';
import { ListboxPreview as Listbox } from '../index.js';
import ListboxListWrapper from '../__fixtures__/ListboxListWrapper.svelte';
import ListboxItemHost from '../__fixtures__/ListboxItemHost.svelte';

describe('<Listbox.Item />', () => {
  describeConformance(Listbox.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ListboxListWrapper,
    componentProps: { value: 'a' },
  }));

  it('sets aria-selected to true on selected items and false on the others', () => {
    render(ListboxItemHost, { mode: 'basic' });

    expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'false');
  });

  it('leaves a portaled action to its button and still handles clicks on item descendants', async () => {
    const user = userEvent.setup();
    const handleSave = vi.fn();
    const handleValueChange = vi.fn();
    render(ListboxItemHost, {
      mode: 'portaledAction',
      onSave: handleSave,
      onValueChange: handleValueChange,
    });

    const item = screen.getByRole('option', { name: 'Apple' });
    const save = screen.getByRole('button', { name: 'Save' });
    expect(item).toHaveAttribute('aria-selected', 'true');
    await user.click(save);
    expect(handleSave).toHaveBeenCalledOnce();
    expect(handleValueChange).not.toHaveBeenCalled();
    expect(item).toHaveAttribute('aria-selected', 'true');
    expect(item).not.toHaveAttribute('data-highlighted');
    expect(save).toHaveFocus();

    expect(await fireEvent.mouseDown(save, { shiftKey: true })).toBe(true);
    expect(save).toHaveFocus();

    await user.click(screen.getByText('Apple'));
    expect(handleValueChange.mock.calls.map(([value]) => value)).toEqual([[]]);
  });

  describe('prop: value', () => {
    it('selects the new value after the value of a rendered item changes', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      const { rerender } = render(ListboxItemHost, {
        mode: 'dynamicSecondValue',
        secondValue: 'b',
        onValueChange: handleValueChange,
      });

      await rerender({
        mode: 'dynamicSecondValue',
        secondValue: 'b2',
        onValueChange: handleValueChange,
      });
      await user.click(screen.getByRole('option', { name: 'b' }));

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(['b2']);
    });

    it.each([
      { name: 'logs an error when two items share a value', secondValue: 'a', expected: 1 },
      { name: 'does not log an error when every value is unique', secondValue: 'b', expected: 0 },
    ])('$name', ({ secondValue, expected }) => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(ListboxItemHost, { mode: 'twoValues', secondValue });

      const duplicateErrors = consoleErrorSpy.mock.calls.filter((call) =>
        String(call[0]).includes('have the value a'),
      );
      consoleErrorSpy.mockRestore();
      expect(duplicateErrors).toHaveLength(expected);
    });

    it.each([
      {
        name: 'logs an error when the value of a rendered item changes to the value of another item',
        nextValues: ['a', 'a'],
        expected: 1,
      },
      {
        name: 'does not log an error when two rendered items swap values',
        nextValues: ['b', 'a'],
        expected: 0,
      },
    ])('$name', async ({ nextValues, expected }) => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { rerender } = render(ListboxItemHost, { mode: 'dynamicValues', values: ['a', 'b'] });
      const getDuplicateErrors = () =>
        consoleErrorSpy.mock.calls.filter((call) => String(call[0]).includes('have the value'));
      expect(getDuplicateErrors()).toHaveLength(0);

      await rerender({ mode: 'dynamicValues', values: nextValues });

      const duplicateErrors = getDuplicateErrors();
      consoleErrorSpy.mockRestore();
      expect(duplicateErrors).toHaveLength(expected);
    });

    it('does not log an error when an item takes the value of an item removed with it, without the list rendering', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { rerender } = render(ListboxItemHost, { mode: 'rows', rows: ['a', 'b'] });

      await rerender({ mode: 'rows', rows: ['b'] });

      const duplicateErrors = consoleErrorSpy.mock.calls.filter((call) =>
        String(call[0]).includes('have the value'),
      );
      consoleErrorSpy.mockRestore();
      expect(screen.getAllByRole('option')).toHaveLength(1);
      expect(duplicateErrors).toHaveLength(0);
    });
  });

  describe('prop: disabled', () => {
    it('only prevents activation and handled navigation keys on a disabled item', async () => {
      render(ListboxItemHost, { mode: 'disabledKeys' });
      const [apple, banana] = screen.getAllByRole('option');
      flushSync(() => apple.focus());
      expect(apple).toHaveFocus();
      expect(await fireEvent.keyDown(apple, { key: 'PageDown' })).toBe(true);
      expect(await fireEvent.keyDown(apple, { key: 'f', ctrlKey: true })).toBe(true);
      expect(await fireEvent.keyDown(apple, { key: 'f', metaKey: true })).toBe(true);
      expect(await fireEvent.keyDown(apple, { key: 'x' })).toBe(true);
      expect(await fireEvent.keyDown(apple, { key: ' ' })).toBe(false);
      expect(await fireEvent.keyDown(apple, { key: 'Enter' })).toBe(false);
      expect(await fireEvent.keyDown(apple, { key: 'ArrowDown' })).toBe(false);
      expect(banana).toHaveFocus();
    });

    it('allows the default action of a control portaled from a disabled option', async () => {
      const user = userEvent.setup();
      render(ListboxItemHost, { mode: 'portaledCheckbox' });
      const checkbox = screen.getByRole('checkbox', { name: 'Save a copy' });
      expect(checkbox).not.toBeChecked();
      expect(await fireEvent.pointerDown(checkbox)).toBe(true);
      await user.click(checkbox);
      expect(checkbox).toBeChecked();
    });

    it('lets the user keep typing in an editor portaled from an option that becomes disabled', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxItemHost, { mode: 'portaledEditor', disabled: false });
      const input = screen.getByRole('textbox', { name: 'Rename' });

      await user.click(input);
      await user.keyboard('x');
      expect(input).toHaveValue('x');

      await rerender({ mode: 'portaledEditor', disabled: true });
      expect(input).toHaveFocus();
      await user.keyboard('y');

      expect(input).toHaveValue('xy');
    });

    it.each([
      { name: 'leaves the item out of', disabled: true, expected: ['a', 'c'] },
      { name: 'includes the item in', disabled: false, expected: ['a', 'b', 'c'] },
    ])('$name select all after it rendered enabled: $disabled', async ({ disabled, expected }) => {
      const handleValueChange = vi.fn();
      const { rerender } = render(ListboxItemHost, {
        mode: 'disabledSelectAll',
        disabled: false,
        onValueChange: handleValueChange,
      });

      await rerender({
        mode: 'disabledSelectAll',
        disabled,
        onValueChange: handleValueChange,
      });
      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      fireEvent.keyDown(itemA, { key: 'a', ctrlKey: true });

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([expected]);
    });
  });

  describe('prop: nativeButton', () => {
    it.each([
      { name: 'a div', nativeButton: false, tagName: 'DIV' },
      { name: 'a button', nativeButton: true, tagName: 'BUTTON' },
    ])('selects the item rendered as $name when pressed', async ({ nativeButton, tagName }) => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxItemHost, {
        mode: 'nativeButton',
        nativeButton,
        onValueChange: handleValueChange,
      });

      const item = screen.getByRole('option', { name: 'a' });
      expect(item.tagName).toBe(tagName);

      await user.click(item);

      expect(handleValueChange.mock.lastCall?.[0]).toBe('a');
    });

    it('renders a button that does not submit a form by default', () => {
      render(ListboxItemHost, {
        mode: 'nativeButton',
        nativeButton: true,
        withButtonType: false,
      });

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('type', 'button');
    });

    it.each([
      { name: 'Enter', key: '{Enter}' },
      { name: 'Space', key: ' ' },
    ])('toggles the item rendered as a button once on $name', async ({ key }) => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxItemHost, {
        mode: 'nativeButton',
        multiple: true,
        nativeButton: true,
        withButtonType: false,
        onValueChange: handleValueChange,
      });

      flushSync(() => screen.getByRole('option', { name: 'a' }).focus());
      await user.keyboard(key);

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a']]);
    });
  });

  describe('press with a modifier', () => {
    it.each([
      { name: 'an item', disabled: false },
      { name: 'a disabled item', disabled: true },
    ])('keeps the browser from selecting text and focuses $name', async ({ disabled }) => {
      render(ListboxItemHost, { mode: 'modifierPress', disabled });
      const item = screen.getByRole('option', { name: 'b' });

      // `fireEvent` returns `false` when the default action was prevented.
      expect(await fireEvent.mouseDown(item)).toBe(true);
      expect(item).not.toHaveFocus();

      expect(await fireEvent.mouseDown(item, { shiftKey: true })).toBe(false);
      expect(item).toHaveFocus();
    });

    it('leaves a press with a modifier to the browser in single selection', async () => {
      render(ListboxItemHost, { mode: 'singleModifier' });

      expect(
        await fireEvent.mouseDown(screen.getByRole('option', { name: 'a' }), { shiftKey: true }),
      ).toBe(true);
    });
  });

  describe('held key', () => {
    it.each([
      { name: 'Space', key: ' ' },
      { name: 'Enter', key: 'Enter' },
    ])('toggles an item once while $name is held', ({ key }) => {
      const handleValueChange = vi.fn();
      render(ListboxItemHost, { mode: 'heldKey', onValueChange: handleValueChange });

      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      fireEvent.keyDown(itemA, { key });
      fireEvent.keyDown(itemA, { key, repeat: true });
      fireEvent.keyDown(itemA, { key, repeat: true });
      fireEvent.keyUp(itemA, { key });

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a']]);
    });

    it('presses an item with a click after a held Space is released', () => {
      const handleValueChange = vi.fn();
      render(ListboxItemHost, { mode: 'heldKey', onValueChange: handleValueChange });

      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      fireEvent.keyDown(itemA, { key: ' ' });
      fireEvent.keyDown(itemA, { key: ' ', repeat: true });
      fireEvent.keyUp(itemA, { key: ' ' });
      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a']]);

      fireEvent.click(itemA, { detail: 1 });

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a'], []]);
    });

    it('presses an item with a click after focus left it while Space was held', () => {
      const handleValueChange = vi.fn();
      render(ListboxItemHost, { mode: 'heldKeyWithOutside', onValueChange: handleValueChange });

      const itemA = screen.getByRole('option', { name: 'a' });
      const outside = screen.getByRole('button', { name: 'outside' });
      flushSync(() => itemA.focus());
      fireEvent.keyDown(itemA, { key: ' ' });
      fireEvent.keyDown(itemA, { key: ' ', repeat: true });
      flushSync(() => outside.focus());
      fireEvent.keyUp(outside, { key: ' ' });
      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a']]);

      fireEvent.click(itemA, { detail: 1 });

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['a'], []]);
    });
  });
});
