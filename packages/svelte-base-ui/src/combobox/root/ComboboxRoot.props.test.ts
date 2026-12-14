import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../../internals/reasons.js';
import RootPropsHost from './__fixtures__/RootPropsHost.svelte';

describe('<Combobox.Root /> — props, sync, grid, multiple, filter & filteredItems', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('prop: id', () => {
    it('opens on paste input events', async () => {
      render(RootPropsHost, { mode: 'id-outside' });

      const input = screen.getByRole('combobox');
      const inputEvent = new InputEvent('input', {
        bubbles: true,
        inputType: 'insertFromPaste',
        data: 'a',
      });
      (input as HTMLInputElement).value = 'a';
      input.dispatchEvent(inputEvent);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });
    });

    it('sets the id on the input when it is outside the popup', async () => {
      render(RootPropsHost, { mode: 'id-outside', id: 'test-id' });

      const input = screen.getByRole('combobox');
      await waitFor(() => {
        expect(input).toHaveAttribute('id', 'test-id');
      });
    });

    it('sets the id on the trigger when the input is inside the popup', () => {
      render(RootPropsHost, { mode: 'id-inside', id: 'test-id' });

      const trigger = screen.getByTestId('trigger');
      const input = screen.getByTestId('input');

      expect(trigger).toHaveAttribute('id', 'test-id');
      expect(input).not.toHaveAttribute('id', 'test-id');
    });
  });

  describe('prop: disabled', () => {
    it('should render disabled state on all interactive components', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'disabled' });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      expect(input).toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('disabled');

      await user.click(trigger);
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('should not open popup when disabled', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'disabled' });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      await user.click(input);
      expect(screen.queryByRole('listbox')).toBe(null);

      await user.click(trigger);
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('should prevent keyboard interactions when disabled', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'disabled' });

      const input = screen.getByTestId('input');
      await user.type(input, 'a');
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('should set disabled attribute on hidden input', () => {
      render(RootPropsHost, { mode: 'disabled', name: 'test' });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).toHaveAttribute('disabled');
    });
  });

  describe('prop: required', () => {
    it('does not mark the hidden input as required when selection exists in multiple mode', () => {
      render(RootPropsHost, { mode: 'required-multiple', value: ['a'] });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput).not.toHaveAttribute('required');
    });

    it('keeps the hidden input required when no selection exists in multiple mode', () => {
      render(RootPropsHost, { mode: 'required-multiple', value: [] });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput).toHaveAttribute('required');
    });
  });

  describe('prop: readOnly', () => {
    it('should render readOnly state on the input', () => {
      render(RootPropsHost, { mode: 'readonly' });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('aria-readonly', 'true');
      expect(input).toHaveAttribute('readonly');
    });

    it('should expose aria-autocomplete="none" when readOnly', () => {
      render(RootPropsHost, { mode: 'readonly' });

      expect(screen.getByTestId('input')).toHaveAttribute('aria-autocomplete', 'none');
    });

    it('should open the popup from the input and the trigger when readOnly', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'readonly' });

      await user.click(screen.getByTestId('input'));
      expect(await screen.findByRole('listbox')).toHaveAttribute('aria-readonly', 'true');

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(screen.getByTestId('trigger'));
      expect(await screen.findByRole('listbox')).not.toBe(null);
    });

    it('should browse the items with the arrow keys when readOnly', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'readonly' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await screen.findByRole('listbox');

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-highlighted');
      });
    });

    it('should not change the input value when typing while readOnly', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootPropsHost, { mode: 'readonly', onInputValueChange });

      const input = screen.getByTestId('input');
      await user.type(input, 'a');

      expect(input).toHaveValue('');
      expect(onInputValueChange).not.toHaveBeenCalled();
    });

    it('should set readOnly attribute on hidden input', () => {
      render(RootPropsHost, { mode: 'readonly', name: 'test' });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).toHaveAttribute('readonly');
    });

    it('should prevent value changes when readOnly with items', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(RootPropsHost, {
        mode: 'readonly',
        defaultOpen: true,
        onValueChange: handleValueChange,
      });

      await user.click(screen.getByTestId('item-a'));
      expect(handleValueChange.mock.calls.length).toBe(0);
    });

    it('should not submit the form with Enter on a highlighted item when readOnly', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(RootPropsHost, { mode: 'readonly-form', onSubmit });

      await user.click(screen.getByTestId('input'));
      await screen.findByRole('listbox');

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
      });

      await user.keyboard('{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should report arrow-key highlights as keyboard-driven when readOnly', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'readonly', onItemHighlighted });

      await user.click(screen.getByTestId('input'));
      await screen.findByRole('listbox');
      onItemHighlighted.mockClear();

      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'a',
          expect.objectContaining({ reason: 'keyboard' }),
        );
      });
    });

    it('should not commit a value with Enter on a highlighted item when readOnly', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(RootPropsHost, { mode: 'readonly', onValueChange: handleValueChange });

      const input = screen.getByTestId('input');
      await user.click(input);
      await screen.findByRole('listbox');

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
      });

      await user.keyboard('{Enter}');

      expect(handleValueChange.mock.calls.length).toBe(0);
      expect(input).toHaveValue('');
    });
  });

  describe('prop: itemToStringLabel', () => {
    const items = [
      { country: 'United States', code: 'US' },
      { country: 'Canada', code: 'CA' },
      { country: 'Australia', code: 'AU' },
    ];

    it('uses itemToStringLabel for input value synchronization', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'item-to-string',
        items,
        itemToStringLabel: (item: any) => item.country,
        itemToStringValue: (item: any) => item.code,
        defaultOpen: true,
      });

      const input = screen.getByRole('combobox');
      await user.click(screen.getByText('Canada'));
      expect(input).toHaveValue('Canada');
    });

    it('shows the label for a controlled object value not in items', () => {
      const value = { country: 'Japan', code: 'JP' };
      render(RootPropsHost, {
        mode: 'item-to-string',
        items,
        value,
        itemToStringLabel: (item: any) => item.country,
        itemToStringValue: (item: any) => item.code,
      });

      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('Japan');
    });
  });

  describe('prop: itemToStringValue', () => {
    const items = [
      { country: 'United States', code: 'US' },
      { country: 'Canada', code: 'CA' },
      { country: 'Australia', code: 'AU' },
    ];

    it('uses itemToStringValue for form submission', () => {
      render(RootPropsHost, {
        mode: 'item-to-string',
        name: 'country',
        items,
        itemToStringLabel: (item: any) => item.country,
        itemToStringValue: (item: any) => item.code,
        defaultValue: items[0],
      });

      const hiddenInput = screen.getByDisplayValue('US');
      expect(hiddenInput.tagName).toBe('INPUT');
      expect(hiddenInput).toHaveAttribute('name', 'country');
    });

    it('uses itemToStringValue for multiple selection form submission', () => {
      const values = [items[0], items[1]];
      render(RootPropsHost, {
        mode: 'item-to-string',
        name: 'countries',
        items,
        itemToStringLabel: (item: any) => item.country,
        itemToStringValue: (item: any) => item.code,
        multiple: true,
        defaultValue: values,
      });

      for (const val of values) {
        const input = screen.getByDisplayValue(val!.code);
        expect(input.tagName).toBe('INPUT');
        expect(input).toHaveAttribute('name', 'countries');
      }
    });
  });

  describe('initial input value derivation', () => {
    it('derives input from defaultValue on first mount when unspecified', () => {
      render(RootPropsHost, { mode: 'input-derivation', defaultValue: 'apple' });
      expect(screen.getByRole('combobox')).toHaveValue('apple');
    });

    it('derives input from defaultValue on first mount with items prop', () => {
      const items = [{ value: 'apple', label: 'Apple' }];
      render(RootPropsHost, { mode: 'input-derivation', items, defaultValue: items[0] });
      expect(screen.getByRole('combobox')).toHaveValue('Apple');
    });

    it('derives input from controlled value on first mount when unspecified', () => {
      render(RootPropsHost, { mode: 'input-derivation', value: 'banana' });
      expect(screen.getByRole('combobox')).toHaveValue('banana');
    });

    it('defaultInputValue overrides derivation when provided', () => {
      render(RootPropsHost, {
        mode: 'input-derivation',
        defaultValue: 'apple',
        defaultInputValue: 'x',
      });
      expect(screen.getByRole('combobox')).toHaveValue('x');
    });

    it('inputValue overrides derivation when provided', () => {
      render(RootPropsHost, { mode: 'input-derivation', value: 'apple', inputValue: 'x' });
      expect(screen.getByRole('combobox')).toHaveValue('x');
    });

    it('multiple mode initial input remains empty', () => {
      const items = [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ];
      render(RootPropsHost, { mode: 'input-derivation', multiple: true, items });
      const input = screen.getAllByRole('combobox').find((element) => element.tagName === 'INPUT');
      expect(input).toHaveValue('');
    });

    it('does not set input value for input-inside-popup pattern', () => {
      render(RootPropsHost, { mode: 'input-derivation-popup' });
      const input = screen.getAllByRole('combobox').find((element) => element.tagName === 'INPUT');
      expect(input).toHaveValue('');
    });
  });

  describe('input value synchronization', () => {
    it('updates derived input when controlled value changes externally', async () => {
      const items = [
        { value: 'apple', label: 'Apple' },
        { value: 'banana', label: 'Banana' },
      ];

      const { rerender } = render(RootPropsHost, {
        mode: 'input-derivation',
        items,
        value: items[0],
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(input).toHaveValue('Apple');

      await rerender({ mode: 'input-derivation', items, value: items[1] });
      expect(input).toHaveValue('Banana');
    });

    it('does not force-mount the list when controlled value changes externally', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'sync-no-force-mount' });

      expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0);

      await user.click(screen.getByRole('button', { name: 'Set' }));

      expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0);
      expect(screen.getByTestId('items-input')).toHaveValue('Banana');
      expect(screen.getByTestId('plain-input')).toHaveValue('Banana');
    });

    it('re-derives input when items array changes', async () => {
      const initialItems = [
        { value: 'a', label: 'Apple' },
        { value: 'b', label: 'Banana' },
      ];

      const { rerender } = render(RootPropsHost, {
        mode: 'input-derivation',
        items: initialItems,
        value: initialItems[0],
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(input).toHaveValue('Apple');

      const nextItems = [
        { value: 'a', label: 'Apricot' },
        { value: 'b', label: 'Banana' },
        { value: 'c', label: 'Cherry' },
      ];

      await rerender({ mode: 'input-derivation', items: nextItems, value: nextItems[0] });
      expect(input).toHaveValue('Apricot');

      const sameLengthDifferentItems = [
        { value: 'a', label: 'Ambrosia' },
        { value: 'b', label: 'Blue Java' },
        { value: 'c', label: 'Clementine' },
      ];

      await rerender({
        mode: 'input-derivation',
        items: sameLengthDifferentItems,
        value: sameLengthDifferentItems[0],
      });
      expect(input).toHaveValue('Ambrosia');
    });

    it('restores the selected label after a one-step clear and items reload', async () => {
      const user = userEvent.setup();
      const itemToStringLabel = (item: string) => (item === 'apple' ? 'Apple' : item);
      const { rerender } = render(RootPropsHost, {
        mode: 'sync-locked-value',
        items: ['apple'],
        value: 'apple',
        itemToStringLabel,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(input).toHaveValue('Apple');

      await user.clear(input);
      expect(input).toHaveValue('');

      await rerender({
        mode: 'sync-locked-value',
        items: ['apple'],
        value: 'apple',
        itemToStringLabel,
      });
      expect(input).toHaveValue('Apple');
    });

    it('reports a single input value change when the controlled value changes', async () => {
      const onInputValueChange = vi.fn();
      const items = [
        { value: 'a', label: 'Apple' },
        { value: 'b', label: 'Banana' },
        { value: 'c', label: 'Cherry' },
      ];

      const { rerender } = render(RootPropsHost, {
        mode: 'input-derivation',
        items,
        value: items[0],
        onInputValueChange,
      });

      const input = screen.getByRole<HTMLInputElement>('combobox');

      await rerender({ mode: 'input-derivation', items, value: items[1], onInputValueChange });
      expect(input).toHaveValue('Banana');
      expect(onInputValueChange).toHaveBeenCalledTimes(1);

      await rerender({ mode: 'input-derivation', items, value: items[2], onInputValueChange });
      expect(input).toHaveValue('Cherry');
      expect(onInputValueChange).toHaveBeenCalledTimes(2);

      await rerender({ mode: 'input-derivation', items, value: items[0], onInputValueChange });
      expect(input).toHaveValue('Apple');
      expect(onInputValueChange).toHaveBeenCalledTimes(3);
    });

    it('syncs again after a canceled sync to the same label', async () => {
      let cancelSync = false;
      const onInputValueChange = (_: string, eventDetails: any) => {
        if (cancelSync && eventDetails.reason === 'none') {
          eventDetails.cancel();
        }
      };

      const { rerender } = render(RootPropsHost, {
        mode: 'sync-locked-value',
        items: ['One', 'Two'],
        value: 'One',
        onInputValueChange,
      });
      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(input).toHaveValue('One');

      cancelSync = true;
      await rerender({
        mode: 'sync-locked-value',
        items: ['One', 'Two'],
        value: 'Two',
        onInputValueChange,
      });
      expect(input).toHaveValue('One');

      cancelSync = false;
      await rerender({
        mode: 'sync-locked-value',
        items: ['One', 'Two'],
        value: 'One',
        onInputValueChange,
      });
      expect(input).toHaveValue('One');

      await rerender({
        mode: 'sync-locked-value',
        items: ['One', 'Two'],
        value: 'Two',
        onInputValueChange,
      });
      expect(input).toHaveValue('Two');
    });

    it('reports a single input value change when the selection is remapped', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootPropsHost, { mode: 'sync-remap', onInputValueChange });

      await user.click(screen.getByRole('option', { name: 'Banana' }));

      expect(screen.getByRole<HTMLInputElement>('combobox')).toHaveValue('Cherry');
      expect(
        onInputValueChange.mock.calls.map(([next, details]) => [next, details.reason]),
      ).toEqual([
        ['Banana', 'item-press'],
        ['Cherry', 'none'],
      ]);
    });

    it('re-syncs the input when the resolved label of an unchanged value changes', async () => {
      const { rerender } = render(RootPropsHost, {
        mode: 'sync-locked-value',
        items: ['a', 'b'],
        value: 'b',
        itemToStringLabel: (value: string) => value,
      });
      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(input).toHaveValue('b');

      await rerender({
        mode: 'sync-locked-value',
        items: ['a', 'b'],
        value: 'b',
        itemToStringLabel: (value: string) => (value === 'b' ? 'Banana' : value),
      });
      expect(input).toHaveValue('Banana');
    });

    it('restores derived input after items load asynchronously', async () => {
      const { rerender } = render(RootPropsHost, {
        mode: 'sync-locked-value',
        items: [],
        value: 'banana',
      });
      const input = screen.getByRole<HTMLInputElement>('combobox');
      expect(input).toHaveValue('banana');

      await rerender({
        mode: 'sync-locked-value',
        items: ['apple', 'banana', 'bread'],
        value: 'banana',
      });
      expect(input).toHaveValue('banana');

      await rerender({
        mode: 'sync-locked-value',
        items: ['banana'],
        value: 'banana',
      });
      expect(input).toHaveValue('banana');
    });
  });

  describe('prop: grid', () => {
    it('sets grid roles when grid is enabled and rows are used', () => {
      render(RootPropsHost, { mode: 'grid-2x3' });

      const grid = screen.getByRole('grid');
      expect(grid).not.toBe(null);
      const cells = screen.getAllByRole('gridcell');
      expect(cells).toHaveLength(6);
    });

    it('arrow keys navigate across rows and columns in grid mode', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-2x3', onItemHighlighted });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('6'));

      await user.keyboard('{ArrowLeft}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
    });

    it('does not re-report the highlight on keys the grid does not handle', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-2x2', onItemHighlighted });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));
      onItemHighlighted.mockClear();

      await user.keyboard('{Shift}');
      await Promise.resolve();
      expect(onItemHighlighted).not.toHaveBeenCalled();

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
      expect(onItemHighlighted).toHaveBeenCalledTimes(1);
    });

    it('moves the input caret on ArrowLeft when no item is highlighted in grid mode', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-1x2', onItemHighlighted });

      const input = screen.getByTestId<HTMLInputElement>('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.type(input, 'abc');
      expect(input.value).toBe('abc');
      expect(input.selectionStart).toBe(3);

      await user.keyboard('{ArrowLeft}');

      expect(input.selectionStart).toBe(2);
      expect(input.selectionEnd).toBe(2);
      expect(onItemHighlighted).not.toHaveBeenCalled();
    });

    it('moves the input caret on ArrowRight when no item is highlighted in grid mode', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-1x2', onItemHighlighted });

      const input = screen.getByTestId<HTMLInputElement>('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.type(input, 'abc');
      input.setSelectionRange(1, 1);
      expect(input.selectionStart).toBe(1);

      await user.keyboard('{ArrowRight}');

      expect(input.selectionStart).toBe(2);
      expect(input.selectionEnd).toBe(2);
      expect(onItemHighlighted).not.toHaveBeenCalled();
    });

    it('keeps grid navigation when autoHighlight surfaces an item before typing arrow keys', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-1x2', autoHighlight: true, onItemHighlighted });

      const input = screen.getByTestId<HTMLInputElement>('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.type(input, 'a');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
    });

    it('mirrors horizontal grid navigation in RTL mode', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-rtl', onItemHighlighted });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

      await user.keyboard('{ArrowLeft}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

      await user.keyboard('{ArrowLeft}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
    });

    it('supports uneven rows navigation', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-uneven', onItemHighlighted });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('7'));

      await user.keyboard('{ArrowLeft}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('6'));

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('4'));
    });

    it('supports uneven rows navigation within groups', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'grid-uneven-groups', onItemHighlighted });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

      await user.keyboard('{ArrowUp}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('7'));
    });

    it('does not render aria-orientation on the grid role', () => {
      render(RootPropsHost, { mode: 'grid-1x2' });

      const grid = screen.getByRole('grid');
      expect(grid).not.toHaveAttribute('aria-orientation');
    });

    it('renders groups with the rowgroup role', () => {
      render(RootPropsHost, { mode: 'grid-rowgroup' });

      expect(screen.queryByRole('group')).toBeNull();
      expect(screen.getByRole('rowgroup')).toHaveAccessibleName('Fruits');
    });
  });

  describe('prop: multiple', () => {
    it('"single" selects and closes, then reopens with selection focused', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'multiple-outside', multiple: false, defaultOpen: true });

      const input = screen.getByTestId('input');
      await user.click(screen.getByRole('option', { name: 'apricot' }));
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(input).toHaveValue('apricot');

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      expect(screen.getByRole('option', { name: 'apricot' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('"single" keeps the popup open when selection is canceled', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn((_value: any, details: any) => {
        details.cancel();
      });
      render(RootPropsHost, {
        mode: 'multiple-outside',
        multiple: false,
        defaultOpen: true,
        onValueChange,
      });

      const input = screen.getByTestId('input');
      await user.click(screen.getByRole('option', { name: 'apricot' }));

      expect(onValueChange).toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(input).not.toHaveValue('apricot');
    });

    it('"multiple" clears uncontrolled input after select when filtering', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'multiple-outside', multiple: true });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      await Promise.resolve();
      await user.click(screen.getByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(input).toHaveValue('');
    });

    it('keeps the active item when the post-selection input clear is canceled', async ({
      onTestFinished,
    }) => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn((_value: string, details: any) => {
        if (details.reason === REASONS.inputClear) {
          details.cancel();
        }
      });

      render(RootPropsHost, {
        mode: 'multiple-inside-no-trigger',
        items: ['apple', 'apricot', 'banana'],
        onInputValueChange,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      const apple = await screen.findByRole('option', { name: 'apple' });
      fireEvent.mouseMove(apple, { pointerType: 'mouse' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

      const ariaMutations: MutationRecord[] = [];
      const observer = new MutationObserver((records) => ariaMutations.push(...records));
      observer.observe(input, {
        attributes: true,
        attributeFilter: ['aria-activedescendant'],
      });
      onTestFinished(() => observer.disconnect());

      fireEvent.click(apple);
      await Promise.resolve();

      expect(onInputValueChange.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
      expect(input).toHaveValue('app');
      expect(apple).toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute('aria-activedescendant', apple.id);
      expect(ariaMutations).toHaveLength(0);
    });

    it('keeps the filter text when the "item-press" close is canceled (input outside popup)', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'multiple-outside',
        multiple: true,
        onOpenChange: (open: boolean, eventDetails: any) => {
          if (!open && eventDetails.reason === REASONS.itemPress) {
            eventDetails.cancel();
          }
        },
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      await user.click(await screen.findByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(input).toHaveValue('app');
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(input).toHaveValue('');
    });

    it('marks the close-path clear as an item press only when an item press closed the popup (input outside popup)', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootPropsHost, {
        mode: 'multiple-outside',
        multiple: true,
        onInputValueChange,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      onInputValueChange.mockClear();

      await user.click(await screen.findByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(input).toHaveValue('');
      expect(onInputValueChange.mock.calls.find((call) => call[0] === '')?.[1].isItemPress).toBe(
        true,
      );

      await user.type(input, 'app');
      onInputValueChange.mockClear();

      await user.keyboard('{Escape}');
      await Promise.resolve();

      expect(input).toHaveValue('');
      expect(onInputValueChange.mock.calls.find((call) => call[0] === '')?.[1].isItemPress).toBe(
        false,
      );
    });

    it('keeps the filter text when the selection clear is canceled (input inside popup)', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'multiple-inside-no-trigger',
        onInputValueChange: (_value: string, eventDetails: any) => {
          if (eventDetails.isItemPress) {
            eventDetails.cancel();
          }
        },
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      await user.click(await screen.findByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(input).toHaveValue('app');
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });

    it('keeps the filter text in an inline list when the selection clear is canceled', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'multiple-inline-cancel',
        onInputValueChange: (_value: string, eventDetails: any) => {
          if (eventDetails.isItemPress) {
            eventDetails.cancel();
          }
        },
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      await user.click(await screen.findByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(input).toHaveValue('app');
      expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('still clears the kept filter text once the popup closes', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'multiple-inside',
        onInputValueChange: (_value: string, eventDetails: any) => {
          if (eventDetails.isItemPress) {
            eventDetails.cancel();
          }
        },
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const input = await screen.findByTestId('input');
      await waitFor(() => expect(input).toHaveFocus());

      await user.type(input, 'app');
      await user.click(await screen.findByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(input).toHaveValue('app');

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      await user.click(trigger);

      expect(await screen.findByTestId('input')).toHaveValue('');
    });

    it('clears the input with the "input-clear" reason and the item click event on pointer selection', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootPropsHost, { mode: 'multiple-inside-no-trigger', onInputValueChange });

      await user.type(screen.getByTestId('input'), 'app');
      onInputValueChange.mockClear();

      await user.click(await screen.findByRole('option', { name: 'apple' }));
      await Promise.resolve();

      expect(onInputValueChange).toHaveBeenCalledWith(
        '',
        expect.objectContaining({ reason: REASONS.inputClear }),
      );
      expect(onInputValueChange.mock.lastCall?.[1].event?.type).toBe('click');
      expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
    });

    it('clears the input with the "input-clear" reason and the originating keydown event on keyboard selection', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootPropsHost, { mode: 'multiple-inside-no-trigger', onInputValueChange });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      await screen.findByRole('option', { name: 'apple' });

      await user.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute('data-highlighted'),
      );

      onInputValueChange.mockClear();
      await user.keyboard('{Enter}');
      await Promise.resolve();

      expect(onInputValueChange).toHaveBeenCalledWith(
        '',
        expect.objectContaining({ reason: REASONS.inputClear }),
      );
      expect(onInputValueChange.mock.lastCall?.[1].event?.type).toBe('keydown');
      expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
    });

    it('keeps the filter text when a drag-select release commits the selection', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn((_value: string, eventDetails: any) => {
        if (eventDetails.isItemPress) {
          eventDetails.cancel();
        }
      });
      render(RootPropsHost, { mode: 'multiple-inside-no-trigger', onInputValueChange });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      const apple = await screen.findByRole('option', { name: 'apple' });
      fireEvent.mouseMove(apple, { pointerType: 'mouse' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

      fireEvent.mouseUp(apple, { button: 0 });
      await Promise.resolve();

      expect(input).toHaveValue('app');
      expect(apple).toHaveAttribute('aria-selected', 'true');
      expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
    });

    it('does not close popup when filtering with input inside popup in multiple mode', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'multiple-inside',
        items: ['apple', 'apricot', 'banana'],
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const input = await screen.findByTestId('input');
      await user.type(input, 'app');
      await user.click(screen.getByRole('option', { name: 'apple' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });
      expect(input).toHaveValue('');
    });

    it('keeps the popup input focused through keyboard selection and restores the last selection', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, {
        mode: 'multiple-inside',
        items: ['apple', 'apricot', 'banana'],
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      const input = await screen.findByTestId('input');
      await user.type(input, 'ban');
      await user.keyboard('{ArrowDown}{Enter}');

      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(input).toHaveFocus();
      expect(input).toHaveValue('');
      expect(trigger).toHaveTextContent('banana');
      expect(screen.getByRole('option', { name: 'banana' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
      expect(trigger).toHaveFocus();

      await user.click(trigger);

      const selectedOption = await screen.findByRole('option', { name: 'banana' });
      expect(screen.getByTestId('input')).toHaveValue('');
      expect(selectedOption).toHaveAttribute('aria-selected', 'true');
      await waitFor(() => expect(selectedOption).toHaveAttribute('data-highlighted'));
    });

    it('"multiple" clears typed input on close when no selection made', async () => {
      const user = userEvent.setup();
      const onInput = vi.fn();
      render(RootPropsHost, {
        mode: 'multiple-outside',
        multiple: true,
        defaultOpen: true,
        onInputValueChange: onInput,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'app');
      await Promise.resolve();

      await user.keyboard('{Escape}');

      expect(screen.queryByRole('listbox')).toBe(null);
      expect(input).toHaveValue('');
      expect(onInput.mock.lastCall?.[0]).toBe('');
      expect(onInput.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
    });

    it('does not clear popup input after canceled multiple value changes', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      const onValueChange = vi.fn((_value: any, details: any) => {
        details.cancel();
      });
      render(RootPropsHost, {
        mode: 'multiple-inside',
        onInputValueChange,
        onValueChange,
      });

      await user.click(screen.getByTestId('trigger'));

      const input = await screen.findByTestId('input');
      await screen.findByRole('option', { name: 'apple' });
      await user.type(input, 'app');
      onInputValueChange.mockClear();

      await user.click(screen.getByRole('option', { name: 'apple' }));

      expect(onValueChange).toHaveBeenCalled();
      expect(input).toHaveValue('app');
      expect(onInputValueChange).not.toHaveBeenCalled();
    });

    it('"single" clears typed input on close when no selection made (input outside popup)', async () => {
      const user = userEvent.setup();
      const onInput = vi.fn();
      render(RootPropsHost, {
        mode: 'multiple-outside',
        multiple: false,
        defaultOpen: true,
        onInputValueChange: onInput,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'zz');
      await Promise.resolve();

      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(input).toHaveValue('');
      expect(onInput.mock.lastCall?.[0]).toBe('');
      expect(onInput.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
    });
  });

  describe('prop: filter', () => {
    it('uses custom filter to narrow results', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'filter-custom' });

      const input = screen.getByTestId('input');
      await user.type(input, 'alp');
      await Promise.resolve();

      expect(screen.queryByText('beta')).toBe(null);
      expect(screen.queryByText('alpha')).not.toBe(null);
      expect(screen.queryByText('alphabet')).not.toBe(null);
      expect(screen.queryByText('alpine')).not.toBe(null);
    });

    it('resets filtered results after selecting when using a custom search stringifier', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'filter-multilingual' });
      const input = screen.getByRole('combobox');

      await user.click(input);
      await screen.findByRole('listbox');

      await user.type(input, 'tonari');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'Spirited Away' })).toBe(null);
      });

      await user.click(screen.getByRole('option', { name: 'My Neighbor Totoro' }));
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(input);
      await screen.findByRole('listbox');

      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'Spirited Away' })).not.toBe(null);
      });
    });
  });

  describe('prop: filteredItems', () => {
    it('resets external filteredItems when reopening after a selection', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'filtered-items-reopen' });
      const input = screen.getByRole('combobox');

      await user.click(input);
      await user.type(input, 'one');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'orange' })).toBe(null);
      });

      await user.click(screen.getByRole('option', { name: 'apple' }));
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(input);
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'orange' })).not.toBe(null);
      });
    });

    it('uses filteredItems when items prop is omitted', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'filtered-items-only' });
      const input = screen.getByTestId('input');

      await user.click(input);
      await screen.findByRole('listbox');
      await user.click(screen.getByRole('option', { name: 'Apple' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(input);
      await screen.findByRole('listbox');

      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'Banana' })).not.toBe(null);
      });
    });

    it('highlights the externally filtered item order when filtering reorders items', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'filtered-items-reorder', onItemHighlighted });
      const input = screen.getByTestId('input');

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      onItemHighlighted.mockClear();
      await user.type(input, 'a');

      await waitFor(() => {
        expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
      });

      const [highlightedValue] = onItemHighlighted.mock.lastCall ?? [];
      expect(highlightedValue).toBe('Zucchini');
    });

    it('opens a reordered external list at the selected value in rendered-list coordinates', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootPropsHost, { mode: 'filtered-items-reordered-selected', onItemHighlighted });

      await user.click(screen.getByRole('combobox'));

      const apple = await screen.findByRole('option', { name: 'Apple' });
      const cherry = screen.getByRole('option', { name: 'Cherry' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));
      expect(cherry).not.toHaveAttribute('data-highlighted');
      expect(onItemHighlighted.mock.lastCall?.[0]).toBe('Apple');
    });

    it('resets an initially empty external result when opening a grouped selection', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'filtered-items-grouped-empty' });

      expect(screen.getByTestId('input')).toHaveValue('Banana');

      await user.click(screen.getByTestId('input'));

      expect(await screen.findAllByRole('option')).toHaveLength(3);
      expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  });

  describe('prop: openOnInputClick', () => {
    it('keeps the popup open on a second input click by default', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'open-on-input-click' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
    });

    it('does not open on input click when false, but opens on typing', async () => {
      const user = userEvent.setup();
      render(RootPropsHost, { mode: 'open-on-input-click', openOnInputClick: false });

      const input = screen.getByTestId('input');
      await user.click(input);
      expect(screen.queryByRole('listbox')).toBe(null);

      await user.type(input, 'a');
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });
  });
});
