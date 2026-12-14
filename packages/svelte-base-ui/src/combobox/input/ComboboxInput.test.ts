import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import InputHost from './__fixtures__/InputHost.svelte';

describe('<Combobox.Input />', () => {
  describeConformance(Combobox.Input, () => ({
    refInstanceof: window.HTMLInputElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  describe('prop: disabled', () => {
    it('should render disabled attribute when disabled', () => {
      render(InputHost, { inputDisabled: true });
      expect(screen.getByTestId('input')).toHaveAttribute('disabled');
    });

    it('should inherit disabled state from ComboboxRoot', () => {
      render(InputHost, { disabled: true });
      expect(screen.getByTestId('input')).toHaveAttribute('disabled');
    });

    it('should inherit disabled state from Field.Root', () => {
      render(InputHost, { mode: 'field-disabled' });
      expect(screen.getByTestId('input')).toHaveAttribute('disabled');
    });

    it('should not open popup when disabled', async () => {
      const user = userEvent.setup();
      render(InputHost, { inputDisabled: true });

      await user.click(screen.getByTestId('input'));
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('should prioritize local disabled over root disabled', () => {
      render(InputHost, { disabled: false, inputDisabled: true });
      expect(screen.getByTestId('input')).toHaveAttribute('disabled');
    });
  });

  describe('rendering as a different element', () => {
    it('renders as a <textarea> without an invalid `type` attribute and stays editable', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'textarea' });

      const input = screen.getByTestId('input') as HTMLTextAreaElement;
      expect(input.tagName).toBe('TEXTAREA');
      expect(input).not.toHaveAttribute('type');

      await user.type(input, 'app');
      expect(input.value).toBe('app');
    });

    it('applies combobox aria attributes to a <textarea> only while the popup is open', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'textarea' });

      const input = screen.getByTestId('input');

      expect(input).not.toHaveAttribute('role', 'combobox');
      expect(input).not.toHaveAttribute('aria-expanded');
      expect(input).not.toHaveAttribute('aria-controls');

      await user.type(input, 'a');
      const listbox = await screen.findByRole('listbox');

      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
    });

    it('applies combobox aria attributes to an inline <textarea> before it is interacted with', () => {
      render(InputHost, { mode: 'textarea', inline: true });

      const input = screen.getByTestId('input');
      const listbox = screen.getByRole('listbox');

      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
    });
  });

  describe('prop: readOnly', () => {
    it('should render aria-readonly and readonly attributes when readOnly', () => {
      render(InputHost, { readOnly: true });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('aria-readonly', 'true');
      expect(input).toHaveAttribute('readonly');
    });

    it('should open popup when readOnly', async () => {
      const user = userEvent.setup();
      render(InputHost, { readOnly: true });

      await user.click(screen.getByTestId('input'));
      expect(await screen.findByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
    });

    it('should not change the input value when typing while readOnly', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(InputHost, { readOnly: true, onInputValueChange });

      const input = screen.getByTestId('input');
      await user.type(input, 'a');

      expect(input).toHaveValue('');
      expect(onInputValueChange).not.toHaveBeenCalled();
    });

    it('allows interactions when readOnly={false}', async () => {
      const user = userEvent.setup();
      render(InputHost, { readOnly: false });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.click(screen.getByRole('option', { name: 'apple' }));
      expect(input).toHaveValue('apple');
    });
  });

  describe('prop: required', () => {
    it('sets aria-required attribute when required', () => {
      render(InputHost, { required: true });
      expect(screen.getByTestId('input')).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('onOpenChange reason', () => {
    it('fires with reason input-press when Input is clicked', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(InputHost, { items: ['apple', 'banana'], onOpenChange });

      await user.click(screen.getByTestId('input'));

      expect(onOpenChange).toHaveBeenCalled();
      expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
      expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.inputPress);
    });
  });

  describe('interaction behavior', () => {
    it('clears selected value when input text is cleared (single selection)', async () => {
      const user = userEvent.setup();
      render(InputHost, { items: ['apple', 'banana'], defaultValue: 'apple' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      expect(input.value).toBe('apple');

      await user.clear(input);
      expect(input.value).toBe('');

      await user.type(input, 'a');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      for (const opt of screen.getAllByRole('option')) {
        expect(opt).not.toHaveAttribute('aria-selected', 'true');
      }
    });

    it('should open popup on typing when enabled', async () => {
      const user = userEvent.setup();
      render(InputHost);

      await user.type(screen.getByTestId('input'), 'a');
      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('should handle multiple selection with chips when disabled', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'multiple-disabled-chips' });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('disabled');
      expect(screen.getByTestId('chip')).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByTestId('remove')).toHaveAttribute('aria-disabled', 'true');

      await user.type(input, '{backspace}');
      expect(screen.getByTestId('chip')).not.toBe(null);
    });

    it('should handle multiple selection with chips when readOnly', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(InputHost, { mode: 'multiple-readonly-chips', onValueChange: handleValueChange });

      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('aria-readonly', 'true');

      await user.click(input);
      await user.keyboard('{Backspace}');

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByText('banana')).not.toBe(null);
    });

    it('clears selection when pressing Escape and popup is closed', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'escape-clear' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      input.focus();
      await user.keyboard('{Escape}');

      await waitFor(() => expect(input.value).toBe(''));

      await user.type(input, 'a');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      await user.click(screen.getByRole('option', { name: 'apple' }));

      await user.type(input, 'a');
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.keyboard('{Escape}');
      await waitFor(() => expect(input.value).toBe('apple'));
      expect(screen.queryByRole('listbox')).toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => expect(input.value).toBe(''));
    });

    it('pressing Home moves caret to start', async () => {
      const user = userEvent.setup();
      render(InputHost);

      const input = screen.getByRole('combobox') as HTMLInputElement;
      input.focus();
      await user.type(input, 'banana');
      expect(input.value).toBe('banana');

      await user.keyboard('{Home}');
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(0);
    });

    it('pressing End moves caret to end', async () => {
      const user = userEvent.setup();
      render(InputHost);

      const input = screen.getByRole('combobox') as HTMLInputElement;
      input.focus();
      await user.type(input, 'apple');
      expect(input.value).toBe('apple');

      await user.keyboard('{End}');
      expect(input.selectionStart).toBe(input.value.length);
      expect(input.selectionEnd).toBe(input.value.length);
    });

    it('preserves caret position when controlled and inserting in the middle', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'controlled-caret' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      await user.type(input, 'abcd');
      expect(input.value).toBe('abcd');

      await user.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(input.selectionStart).toBe(2);
      expect(input.selectionEnd).toBe(2);

      await user.keyboard('xxx');
      expect(input.value).toBe('abxxxcd');
      expect(input.selectionStart).toBe(5);
      expect(input.selectionEnd).toBe(5);

      await user.keyboard('y');
      expect(input.value).toBe('abxxxycd');
      expect(input.selectionStart).toBe(6);
      expect(input.selectionEnd).toBe(6);
    });

    it('clears the chip highlight when focus returns to the input', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'chips-nav' });

      const input = screen.getByTestId('input');
      input.focus();
      await user.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(screen.getByTestId('chip-banana')).toHaveFocus();

      input.focus();
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByTestId('chip-cherry')).toHaveFocus();
    });

    it('removes the last chip after clicking from a chip back to the input', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(InputHost, {
        mode: 'chips-nav',
        openOnInputClick: false,
        onValueChange: handleValueChange,
      });

      const input = screen.getByTestId('input');
      await user.click(input);
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByTestId('chip-cherry')).toHaveFocus();

      await user.click(input);
      expect(input).toHaveFocus();

      await user.keyboard('{Backspace}');
      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['apple', 'banana']);
    });

    it('removes the last chip after leaving a chip and tabbing back to the input', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(InputHost, { mode: 'chips-outside-tab', onValueChange: handleValueChange });

      const input = screen.getByTestId('input');
      const outside = screen.getByTestId('outside');

      await user.click(outside);
      await user.tab();
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByTestId('chip-cherry')).toHaveFocus();

      await user.click(outside);
      expect(outside).toHaveFocus();

      await user.tab();
      expect(input).toHaveFocus();

      await user.keyboard('{Backspace}');
      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['apple', 'banana']);
    });

    it('keeps focus on the input when navigating toward chips but none are rendered', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'chips-none-rendered' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      input.focus();
      input.setSelectionRange(0, 0);
      await user.keyboard('{ArrowLeft}');

      expect(input).toHaveFocus();
    });

    it('treats a null selectionStart as the beginning of a custom input', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'number-input' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      expect(input.selectionStart).toBe(null);
      input.focus();
      await user.keyboard('{ArrowLeft}');

      expect(screen.getByTestId('chip')).toHaveFocus();
    });

    it('keeps the popup open after modified keyboard navigation', async () => {
      const user = userEvent.setup();
      render(InputHost, { defaultOpen: true });

      const input = screen.getByRole('combobox');
      input.focus();

      await user.keyboard('{Control>}{ArrowDown}{/Control}');
      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('does not select an item for an IME keydown without a highlight', () => {
      const onValueChange = vi.fn();
      render(InputHost, { defaultOpen: true, onValueChange });

      const input = screen.getByRole('combobox');
      input.focus();
      fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, which: 229 });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not restore an inline highlight after the highlighted slot is removed', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'inline-remove' });

      const input = screen.getByRole('combobox');
      input.focus();
      await user.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-activedescendant');

      await user.click(screen.getByRole('button', { name: 'remove items' }));
      await user.click(input);

      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('clears a closed multiple value on Escape and stops propagation', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const onOuterKeyDown = vi.fn();
      render(InputHost, {
        mode: 'escape-outer',
        multiple: true,
        defaultValue: ['apple'],
        onValueChange,
        onOuterKeyDown,
      });

      screen.getByRole('combobox').focus();
      await user.keyboard('{Escape}');

      expect(onValueChange).toHaveBeenCalledWith([], expect.anything());
      expect(onOuterKeyDown).not.toHaveBeenCalled();
    });

    it('lets Escape propagate when a closed multiple value is already empty', async () => {
      const user = userEvent.setup();
      const onOuterKeyDown = vi.fn();
      render(InputHost, {
        mode: 'escape-outer',
        multiple: true,
        defaultValue: [],
        onOuterKeyDown,
      });

      screen.getByRole('combobox').focus();
      await user.keyboard('{Escape}');

      expect(onOuterKeyDown).toHaveBeenCalled();
    });

    it('lets Escape propagate from a closed inline combobox', async () => {
      const user = userEvent.setup();
      const onOuterKeyDown = vi.fn();
      render(InputHost, {
        mode: 'escape-outer',
        inline: true,
        defaultValue: 'apple',
        onOuterKeyDown,
      });

      screen.getByRole('combobox').focus();
      await user.keyboard('{Escape}');

      expect(onOuterKeyDown).toHaveBeenCalled();
    });

    it('closes on an empty composition update when input clicks do not open the popup', async () => {
      render(InputHost, {
        defaultOpen: true,
        defaultInputValue: 'x',
        openOnInputClick: false,
        filter: null,
        items: ['apple'],
      });

      const input = screen.getByRole('combobox');
      fireEvent.compositionStart(input);
      fireEvent.change(input, { target: { value: '' } });

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('clears the highlight on an empty composition update while staying open', async () => {
      const user = userEvent.setup();
      render(InputHost, {
        defaultOpen: true,
        defaultInputValue: 'x',
        filter: null,
        items: ['apple'],
      });

      const input = screen.getByRole('combobox');
      input.focus();
      await user.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-activedescendant');

      fireEvent.compositionStart(input);
      fireEvent.change(input, { target: { value: '' } });

      expect(screen.getByRole('listbox')).not.toBe(null);
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('removes the last rendered chip when pressing Backspace in an empty input', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(InputHost, { mode: 'chips-sliced', onValueChange: handleValueChange });

      await user.click(screen.getByTestId('input'));
      await user.keyboard('{Backspace}');

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['apple', 'cherry']);
    });

    it('removes the last chip after tabbing from a chip back to the input', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(InputHost, { mode: 'chips-tab-back', onValueChange: handleValueChange });

      const input = screen.getByTestId('input');
      await user.click(input);
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByTestId('cherry')).toHaveFocus();

      await user.tab();
      expect(input).toHaveFocus();

      await user.keyboard('{Backspace}');
      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['apple', 'banana']);
    });

    it('focuses the last chip with ArrowLeft after tabbing from a chip back to the input', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'chips-tab-back' });

      const input = screen.getByTestId('input');
      const lastChip = screen.getByTestId('cherry');

      await user.click(input);
      await user.keyboard('{ArrowLeft}');
      expect(lastChip).toHaveFocus();

      await user.tab();
      expect(input).toHaveFocus();

      await user.keyboard('{ArrowLeft}');
      expect(lastChip).toHaveFocus();
    });

    it('removes the last selected value when no chips are rendered', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(InputHost, { mode: 'chips-summary-only', onValueChange: handleValueChange });

      await user.click(screen.getByTestId('input'));
      await user.keyboard('{Backspace}');

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['apple']);
    });

    it('closes the popup when tabbing out', async () => {
      const user = userEvent.setup();
      render(InputHost, { mode: 'tab-out' });

      const input = screen.getByRole('combobox');
      const button = screen.getByTestId('button');

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.tab();
      await waitFor(() => expect(button).toHaveFocus());
      expect(screen.queryByRole('listbox')).toBe(null);

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.tab();
      await waitFor(() => expect(button).toHaveFocus());
      expect(screen.queryByRole('listbox')).toBe(null);
    });
  });

  describe('data state attributes', () => {
    it('toggles data-list-empty when the filtered list is empty', async () => {
      const user = userEvent.setup();
      render(InputHost, { items: ['apple', 'banana'] });

      const input = screen.getByRole('combobox');
      await user.click(input);

      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      expect(input).not.toHaveAttribute('data-list-empty');

      await user.type(input, 'zzz');
      expect(input).toHaveAttribute('data-list-empty');

      await user.clear(input);
      expect(input).not.toHaveAttribute('data-list-empty');
    });
  });
});
