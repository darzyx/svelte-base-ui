import { expect, vi, describe, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { NumberField as NumberFieldBase } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { REASONS } from '../../internals/reasons.js';
import type { NumberFieldRootChangeEventDetails, NumberFieldRootProps } from '../types.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';
import NumberFieldFormOwnershipHost from '../__fixtures__/NumberFieldFormOwnershipHost.svelte';
import { pasteText } from '../__fixtures__/testUtils.js';

function renderFullNumberField(
  rootProps: Omit<NumberFieldRootProps, 'children'> = {},
  extra: Record<string, any> = {},
) {
  return render(NumberFieldTestHost, {
    withGroup: true,
    withInput: true,
    withIncrement: true,
    withDecrement: true,
    withScrubArea: true,
    rootProps,
    ...extra,
  });
}

describe('<NumberField />', () => {
  describeConformance(NumberFieldBase.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));

  describe('prop: defaultValue', () => {
    it('should accept a number value', () => {
      renderFullNumberField({ defaultValue: 1 });
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('1');
    });

    it('should accept an `undefined` value', () => {
      renderFullNumberField();
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('');
    });
  });

  describe('prop: value', () => {
    it('should accept a number value that can change over time', async () => {
      const { rerender } = renderFullNumberField(
        {},
        { valueMode: 'controlled-prop', controlledValue: 1 },
      );
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('1');
      await rerender({
        withGroup: true,
        withInput: true,
        withIncrement: true,
        withDecrement: true,
        withScrubArea: true,
        valueMode: 'controlled-prop',
        controlledValue: 2,
      });
      expect(input).toHaveValue('2');
    });

    it('should accept an `undefined` value', () => {
      renderFullNumberField();
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('');
    });

    it('should accept a `null` value', () => {
      renderFullNumberField({}, { valueMode: 'controlled-prop', controlledValue: null });
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('');
    });

    it('should be `null` when the input is empty but not trimmed', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-prop', controlledValue: 1 },
      );
      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '  ' } });
      expect(onValueChange.mock.calls[0]?.[0]).toBe(null);
    });
  });

  it('blocks submission when step mismatch occurs', async () => {
    render(NumberFieldTestHost, {
      withNativeForm: true,
      nativeFormTestId: 'form',
      withGroup: true,
      withSubmitButton: true,
      rootProps: { name: 'quantity', min: 0, step: 0.1 },
    });

    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: '0.11' } });

    const hiddenInput = document.querySelector(
      'input[type="number"][name="quantity"]',
    ) as HTMLInputElement;
    expect(hiddenInput).not.toBe(null);
    expect(hiddenInput.validity.stepMismatch).toBe(true);

    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(form.checkValidity()).toBe(false);
  });

  it('does not block submission when step="any"', async () => {
    render(NumberFieldTestHost, {
      withNativeForm: true,
      nativeFormTestId: 'form',
      withGroup: true,
      withSubmitButton: true,
      rootProps: { name: 'quantity', min: 0, step: 'any' },
    });

    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: '0.11' } });

    const hiddenInput = document.querySelector(
      'input[type="number"][name="quantity"]',
    ) as HTMLInputElement;
    expect(hiddenInput).not.toBe(null);
    expect(hiddenInput.validity.stepMismatch).toBe(false);

    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(form.checkValidity()).toBe(true);
  });

  describe('prop: onValueChange', () => {
    it('should be called when the value changes', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ onValueChange }, { valueMode: 'controlled-self', initialValue: 1 });
      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '2' } });
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(2);
    });

    it('should be called with a number when transitioning from `null`', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );
      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '5' } });
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(5);
    });

    it('should be called with `null` when empty and transitioning from a number', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ onValueChange }, { valueMode: 'controlled-self', initialValue: 5 });
      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '' } });
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(null);
    });

    it('includes the reason for parseable typing', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ onValueChange });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '12' } });

      expect(onValueChange).toHaveBeenCalledTimes(1);
      const [, details] = onValueChange.mock.calls[0] as [
        number | null,
        NumberFieldRootChangeEventDetails,
      ];
      expect(details.reason).toBe(REASONS.inputChange);
    });

    it('includes the reason when clearing the value', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 5, onValueChange });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '' } });

      expect(onValueChange).toHaveBeenCalledTimes(1);
      const [, details] = onValueChange.mock.calls[0] as [
        number | null,
        NumberFieldRootChangeEventDetails,
      ];
      expect(details.reason).toBe(REASONS.inputClear);
    });

    it('includes the reason for keyboard increments', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 1, onValueChange });
      const input = screen.getByRole('textbox');

      input.focus();
      await fireEvent.keyDown(input, { key: 'ArrowUp' });

      expect(onValueChange).toHaveBeenCalledTimes(1);
      const [, details] = onValueChange.mock.calls[0] as [
        number | null,
        NumberFieldRootChangeEventDetails,
      ];
      expect(details.reason).toBe('keyboard');
    });

    it('includes the reason for increment button presses', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 1, onValueChange });
      const incrementButton = screen.getByRole('button', { name: 'Increase' });

      await fireEvent.click(incrementButton);

      expect(onValueChange.mock.calls.length).toBe(1);
      const [, details] = onValueChange.mock.calls[0] as [
        number | null,
        NumberFieldRootChangeEventDetails,
      ];
      expect(details.reason).toBe('increment-press');
    });

    it('includes the reason for decrement button presses', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 1, onValueChange });
      const decrementButton = screen.getByRole('button', { name: 'Decrease' });

      await fireEvent.click(decrementButton);

      expect(onValueChange.mock.calls.length).toBe(1);
      const [, details] = onValueChange.mock.calls[0] as [
        number | null,
        NumberFieldRootChangeEventDetails,
      ];
      expect(details.reason).toBe('decrement-press');
    });

    it('includes the reason for wheel scrubbing', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ allowWheelScrub: true, defaultValue: 4, onValueChange });
      const input = screen.getByRole('textbox');

      input.focus();
      await fireEvent.wheel(input, { deltaY: -100 });

      expect(onValueChange.mock.calls.length).toBe(1);
      const [, details] = onValueChange.mock.calls[0] as [
        number | null,
        NumberFieldRootChangeEventDetails,
      ];
      expect(details.reason).toBe('wheel');
    });
  });

  describe('typing behavior (parseable changes)', () => {
    it('fires onValueChange for each parseable change while typing', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueChange, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '1' } });
      await fireEvent.input(input, { target: { value: '12' } });
      await fireEvent.input(input, { target: { value: '12.' } });
      await fireEvent.input(input, { target: { value: '12.a' } });

      expect(onValueChange.mock.calls.length).toBe(3);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(12);
      expect(onValueChange.mock.calls[2]?.[0]).toBe(12);

      expect(onValueCommitted.mock.calls.length).toBe(0);
    });

    it('does not fire onValueChange for non-numeric composition/partial input', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueChange, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.compositionStart(input);
      await fireEvent.input(input, { target: { value: 'n' } });
      await fireEvent.input(input, { target: { value: 'ni' } });
      await fireEvent.compositionEnd(input);

      expect(onValueChange.mock.calls.length).toBe(0);

      await fireEvent.input(input, { target: { value: '一' } });
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1);

      expect(onValueCommitted.mock.calls.length).toBe(0);
      await fireEvent.blur(input);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(1);
    });

    it('handles sign and decimal partials vs. parseable numbers', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueChange, onValueCommitted, min: -10 });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '-' } });
      await fireEvent.input(input, { target: { value: '.' } });
      await fireEvent.input(input, { target: { value: '0.' } });
      await fireEvent.input(input, { target: { value: '-1' } });
      await fireEvent.input(input, { target: { value: '-1.5' } });

      expect(onValueChange.mock.calls.length).toBe(3);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(0);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(-1);
      expect(onValueChange.mock.calls[2]?.[0]).toBe(-1.5);

      expect(onValueCommitted.mock.calls.length).toBe(0);

      await fireEvent.blur(input);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(-1.5);
    });

    it('allows typing a decimal while replacing a selection', async () => {
      renderFullNumberField({ defaultValue: 12.3, locale: 'en-US' });
      const input = screen.getByRole<HTMLInputElement>('textbox');

      input.focus();

      const decimalIndex = input.value.indexOf('.');
      expect(decimalIndex).toBeGreaterThan(-1);
      input.setSelectionRange(1, decimalIndex + 2);

      const keydownResult = await fireEvent.keyDown(input, { key: '.' });
      expect(keydownResult).toBe(true);
    });

    it('accepts grouping while typing and parses progressively', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      const groupSeparator =
        new Intl.NumberFormat().formatToParts(10000).find((part) => part.type === 'group')?.value ??
        '';
      expect(groupSeparator).not.toBe('');

      renderFullNumberField({ onValueChange, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '1' } });
      await fireEvent.input(input, { target: { value: `1${groupSeparator}` } });
      await fireEvent.input(input, { target: { value: `1${groupSeparator}2` } });
      await fireEvent.input(input, { target: { value: `1${groupSeparator}23` } });
      await fireEvent.input(input, { target: { value: `1${groupSeparator}234` } });

      expect(onValueChange.mock.calls.length).toBe(5);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[2]?.[0]).toBe(12);
      expect(onValueChange.mock.calls[3]?.[0]).toBe(123);
      expect(onValueChange.mock.calls[4]?.[0]).toBe(1234);

      expect(onValueCommitted.mock.calls.length).toBe(0);
      await fireEvent.blur(input);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(1234);
    });

    it('respects locale decimal separator while typing (de-DE)', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueChange, onValueCommitted, locale: 'de-DE' });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '1' } });
      await fireEvent.input(input, { target: { value: '1,' } });
      await fireEvent.input(input, { target: { value: '1,5' } });

      expect(onValueChange.mock.calls.length).toBe(3);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[2]?.[0]).toBe(1.5);

      await fireEvent.blur(input);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(1.5);
    });

    it('parses percent while typing and commits canonical percent value', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({
        onValueChange,
        onValueCommitted,
        format: { style: 'percent' },
      });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '12' } });
      await fireEvent.input(input, { target: { value: '12%' } });

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(0.12);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(0.12);
      expect(onValueCommitted.mock.calls.length).toBe(0);

      await fireEvent.blur(input);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(0.12);
    });

    it('parses an interleaved percent sign while typing (1%2 -> 12%)', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({
        defaultValue: 0.01,
        format: { style: 'percent' },
        locale: 'en-US',
        onValueCommitted,
      });

      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('1%');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '1%2' } });
      await fireEvent.blur(input);

      expect(input).toHaveValue('12%');
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(0.12);
    });

    it('accepts currency symbol while typing and parses numeric value', async () => {
      const onValueChange = vi.fn();
      const format: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };
      const formatter = new Intl.NumberFormat(undefined, format);
      const parts = formatter.formatToParts(12345);
      const groupSeparator = parts.find((part) => part.type === 'group')?.value ?? '';
      expect(groupSeparator).not.toBe('');

      function formatPartialValue(value: string) {
        let valueInserted = false;
        return parts
          .map((part) => {
            if (
              part.type === 'integer' ||
              part.type === 'group' ||
              part.type === 'decimal' ||
              part.type === 'fraction'
            ) {
              if (!valueInserted) {
                valueInserted = true;
                return value;
              }
              return '';
            }
            return part.value;
          })
          .join('');
      }

      renderFullNumberField({ onValueChange, format });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: formatPartialValue('1') } });
      await fireEvent.input(input, {
        target: { value: formatPartialValue(`1${groupSeparator}2`) },
      });

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(12);
    });

    it('accepts multi-character currency symbols while typing (e.g. pt-BR BRL)', async () => {
      const onValueChange = vi.fn();
      const format: Intl.NumberFormatOptions = { style: 'currency', currency: 'BRL' };
      renderFullNumberField({
        defaultValue: 1234.56,
        locale: 'pt-BR',
        format,
        onValueChange,
      });
      const input = screen.getByRole('textbox');
      const formatted = new Intl.NumberFormat('pt-BR', format).format(1234.56);

      await fireEvent.input(input, { target: { value: `${formatted}7` } });

      expect(input).toHaveValue(`${formatted}7`);
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1234.567);
    });

    it('accepts multi-character unit symbols while typing (e.g. km/h)', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        locale: 'en-US',
        format: { style: 'unit', unit: 'kilometer-per-hour' },
        onValueChange,
      });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '1 km/h' } });
      await fireEvent.input(input, { target: { value: '12 km/h' } });

      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(12);
    });

    it('accepts exponent separators while typing (scientific notation)', async () => {
      const onValueChange = vi.fn();
      const format: Intl.NumberFormatOptions = { notation: 'scientific' };
      renderFullNumberField({ locale: 'en-US', format, onValueChange });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '1.5E3' } });

      expect(input).toHaveValue('1.5E3');
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1500);
    });

    it('ignores bidi/format control characters in the value (e.g. RTL exponent signs)', async () => {
      const onValueChange = vi.fn();
      const format: Intl.NumberFormatOptions = { notation: 'scientific' };
      renderFullNumberField({ locale: 'en-US', format, onValueChange });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '5E\u200E-1' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(0.5);
    });

    it('allows deleting trailing currency symbols with locale literals', async () => {
      const onValueChange = vi.fn();
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      };
      const formatter = new Intl.NumberFormat('de-DE', format);

      renderFullNumberField({
        defaultValue: 12.34,
        locale: 'de-DE',
        format,
        onValueChange,
      });
      const input = screen.getByRole('textbox');
      const formatted = formatter.format(12.34);
      const withoutCurrency = formatted.replace('€', '');

      await fireEvent.input(input, { target: { value: withoutCurrency } });

      expect(input).toHaveValue(withoutCurrency);
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(12.34);
    });

    it('allows backspace to remove trailing currency symbol that follows a locale literal', async () => {
      const onValueChange = vi.fn();
      const format: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      };
      const formatter = new Intl.NumberFormat('de-DE', format);

      renderFullNumberField({
        defaultValue: 12.34,
        locale: 'de-DE',
        format,
        onValueChange,
      });

      const input = screen.getByRole('textbox');
      const formatted = formatter.format(12.34);
      const afterBackspace = formatted.slice(0, -1);

      input.focus();

      const keydownResult = await fireEvent.keyDown(input, { key: 'Backspace' });
      expect(keydownResult).toBe(true);

      await fireEvent.input(input, { target: { value: afterBackspace } });

      expect(input).toHaveValue(afterBackspace);
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(12.34);
    });

    it('does not commit on blur for invalid input', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.input(input, { target: { value: '.' } });
      expect(input).toHaveValue('.');
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(0);
    });
  });

  describe('prop: onValueCommitted', () => {
    it('fires on blur with committed numeric value', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '123.' } });
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(123);
    });

    it('fires null on blur when input is cleared', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 5, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '' } });
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(null);
    });

    it('reports and displays the clamped value on blur, not the raw input', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ max: 10, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '1000' } });
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(10);
      expect(input).toHaveValue('10');
    });

    it('reports and displays the min-clamped value on blur, not the raw input', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ min: 0, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '-50' } });
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.calls[0]?.[0]).toBe(0);
      expect(input).toHaveValue('0');
    });

    it('fires on keyboard interactions (ArrowUp/Down/Home/End)', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 0, min: -10, max: 10, onValueCommitted });

      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(1);

      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(onValueCommitted.mock.calls.length).toBe(2);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(0);

      await fireEvent.keyDown(input, { key: 'Home' });
      expect(onValueCommitted.mock.calls.length).toBe(3);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(-10);

      await fireEvent.keyDown(input, { key: 'End' });
      expect(onValueCommitted.mock.calls.length).toBe(4);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
    });

    it('fires when using increment/decrement buttons', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 0, onValueCommitted });

      const input = screen.getByRole('textbox');
      const inc = screen.getByLabelText('Increase');
      const dec = screen.getByLabelText('Decrease');

      await fireEvent.click(inc);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(1);
      expect(input).toHaveValue('1');

      await fireEvent.click(dec);
      expect(onValueCommitted.mock.calls.length).toBe(2);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(0);
      expect(input).toHaveValue('0');
    });

    it('includes the correct reason for increment and decrement button presses', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 0, onValueCommitted });

      const inc = screen.getByLabelText('Increase');
      const dec = screen.getByLabelText('Decrease');

      await fireEvent.click(inc);
      expect(onValueCommitted.mock.lastCall?.[1].reason).toBe(REASONS.incrementPress);

      await fireEvent.click(dec);
      expect(onValueCommitted.mock.lastCall?.[1].reason).toBe(REASONS.decrementPress);
    });

    it('does not fire when blurring an untouched empty field', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(0);
    });

    it('does not fire on keyboard steps that do not change the value', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 5, min: 0, max: 5, onValueCommitted });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.keyDown(input, { key: 'ArrowUp' });
      await fireEvent.keyDown(input, { key: 'End' });
      expect(onValueCommitted.mock.calls.length).toBe(0);

      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(4);
    });

    it('fires once per press-release even after mouseleave/mouseenter during a hold', async () => {
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 0, onValueCommitted });
      const inc = screen.getByLabelText('Increase');

      await fireEvent.pointerDown(inc, { button: 0 });
      await fireEvent.mouseLeave(inc);
      await fireEvent.mouseEnter(inc, { buttons: 1 });
      await fireEvent.pointerUp(inc, { button: 0 });

      expect(onValueCommitted.mock.calls.length).toBe(1);
    });

    it('does not commit a canceled keyboard change', async () => {
      const onValueChange = vi.fn(
        (_value: number | null, details: NumberFieldRootChangeEventDetails) => details.cancel(),
      );
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 0, onValueChange, onValueCommitted });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.keyDown(input, { key: 'ArrowUp' });

      expect(input).toHaveValue('0');
      expect(onValueCommitted.mock.calls.length).toBe(0);
    });

    it('does not commit a canceled clear on blur', async () => {
      const onValueChange = vi.fn(
        (_value: number | null, details: NumberFieldRootChangeEventDetails) => details.cancel(),
      );
      const onValueCommitted = vi.fn();
      renderFullNumberField({ defaultValue: 5, onValueChange, onValueCommitted });
      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '' } });
      await fireEvent.blur(input);

      expect(onValueCommitted.mock.calls.length).toBe(0);
    });
  });

  describe('prop: disabled', () => {
    it('should disable the input', () => {
      renderFullNumberField({ disabled: true });
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('disabled');
    });
  });

  describe('prop: readOnly', () => {
    it('should mark the input as readOnly', () => {
      renderFullNumberField({ readOnly: true });
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('readonly');
    });

    it('keeps focus state in sync on a readOnly field', async () => {
      render(NumberFieldTestHost, {
        withField: true,
        rootProps: { readOnly: true },
        inputProps: { 'data-testid': 'input' },
      });
      const input = screen.getByTestId('input');

      await fireEvent.focus(input);
      expect(input).toHaveAttribute('data-focused', '');

      await fireEvent.blur(input);
      expect(input).not.toHaveAttribute('data-focused');
    });

    it('does not render aria-readonly on stepper buttons', () => {
      renderFullNumberField({ readOnly: true });

      const input = screen.getByRole('textbox');
      const increment = screen.getByRole('button', { name: 'Increase' });
      const decrement = screen.getByRole('button', { name: 'Decrease' });

      expect(input).toHaveAttribute('readonly');
      expect(increment).not.toHaveAttribute('aria-readonly');
      expect(decrement).not.toHaveAttribute('aria-readonly');
      expect(increment).toHaveAttribute('aria-disabled', 'true');
      expect(decrement).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('prop: required', () => {
    it('should mark the input as required', () => {
      renderFullNumberField({ required: true });
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('required');
    });
  });

  describe('prop: name', () => {
    it('should set the name attribute on the hidden input', () => {
      renderFullNumberField({ name: 'test' });
      const hiddenInput = screen.getByText('', {
        selector: 'input[aria-hidden][type=number]',
      });
      expect(hiddenInput).toHaveAttribute('name', 'test');
    });

    it('marks the hidden input readOnly when the field is readOnly', () => {
      renderFullNumberField({ name: 'test', readOnly: true });
      const hiddenInput = screen.getByText('', {
        selector: 'input[aria-hidden][type=number]',
      });
      expect(hiddenInput).toHaveAttribute('readonly');
    });
  });

  describe('prop: min', () => {
    it('prevents the raw value from going below the `min` prop', async () => {
      const fn = vi.fn();
      renderFullNumberField(
        { min: 5, onValueChange: fn },
        { valueMode: 'controlled-self', initialValue: 5 },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '4' } });

      expect(input).toHaveValue('4');
      expect(fn.mock.calls[0]?.[0]).toBe(5);
    });

    it('allows the value to go above the `min` prop', async () => {
      const fn = vi.fn();
      renderFullNumberField(
        { min: 5, onValueChange: fn },
        { valueMode: 'controlled-self', initialValue: 5 },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '6' } });

      expect(input).toHaveValue('6');
    });
  });

  describe('prop: max', () => {
    it('prevents the value from going above the `max` prop', async () => {
      const fn = vi.fn();
      renderFullNumberField(
        { max: 5, onValueChange: fn },
        { valueMode: 'controlled-self', initialValue: 5 },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '6' } });

      expect(input).toHaveValue('6');
      expect(fn.mock.calls[0]?.[0]).toBe(5);
    });

    it('allows the value to go below the `max` prop', async () => {
      const fn = vi.fn();
      renderFullNumberField(
        { max: 5, onValueChange: fn },
        { valueMode: 'controlled-self', initialValue: 5 },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '4' } });

      expect(input).toHaveValue('4');
      expect(fn.mock.calls[0]?.[0]).toBe(4);
    });
  });

  describe('prop: allowOutOfRange', () => {
    it('allows typing a negative value via keyboard when min is 0', async () => {
      renderFullNumberField({ min: 0, allowOutOfRange: true });
      const input = screen.getByRole('textbox') as HTMLInputElement;
      input.focus();

      expect(await fireEvent.keyDown(input, { key: '-' })).toBe(true);
    });

    it('allows range overflow validation when true', async () => {
      render(NumberFieldTestHost, {
        withNativeForm: true,
        nativeFormTestId: 'form',
        withGroup: true,
        withSubmitButton: true,
        rootProps: { name: 'quantity', max: 5, allowOutOfRange: true },
      });

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '6' } });

      const hiddenInput = document.querySelector(
        'input[type="number"][name="quantity"]',
      ) as HTMLInputElement;

      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput.value).toBe('6');
      expect(hiddenInput.validity.rangeOverflow).toBe(true);

      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(form.checkValidity()).toBe(false);
    });

    it('still clamps step interactions when true', async () => {
      renderFullNumberField(
        { defaultValue: 5, max: 5, allowOutOfRange: true, name: 'quantity' },
        { withNativeForm: true, nativeFormTestId: 'form', withSubmitButton: true },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.click(screen.getByLabelText('Increase'));

      const hiddenInput = document.querySelector(
        'input[type="number"][name="quantity"]',
      ) as HTMLInputElement;

      expect(input).toHaveValue('5');
      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput.value).toBe('5');
      expect(hiddenInput.validity.rangeOverflow).toBe(false);

      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(form.checkValidity()).toBe(true);
    });

    it('clamps to range when false', async () => {
      render(NumberFieldTestHost, {
        withNativeForm: true,
        nativeFormTestId: 'form',
        withGroup: true,
        withSubmitButton: true,
        rootProps: { name: 'quantity', max: 5, allowOutOfRange: false },
      });

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '6' } });

      const hiddenInput = document.querySelector(
        'input[type="number"][name="quantity"]',
      ) as HTMLInputElement;

      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput.value).toBe('5');
      expect(hiddenInput.validity.rangeOverflow).toBe(false);

      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(form.checkValidity()).toBe(true);
    });
  });

  describe('prop: step', () => {
    it('defaults to 1', async () => {
      renderFullNumberField({ defaultValue: 5 });
      const input = screen.getByRole('textbox');
      await fireEvent.click(screen.getByLabelText('Increase'));
      expect(input).toHaveValue('6');
    });

    it('should increment the value by the `step` prop', async () => {
      renderFullNumberField({ defaultValue: 4, step: 2 });
      const input = screen.getByRole('textbox');
      await fireEvent.click(screen.getByLabelText('Increase'));
      expect(input).toHaveValue('6');
    });

    it('should snap when incrementing to the nearest multiple of the `step` prop', async () => {
      renderFullNumberField({ defaultValue: 5, step: 2, snapOnStep: true });
      const input = screen.getByRole('textbox');
      await fireEvent.click(screen.getByLabelText('Increase'));
      expect(input).toHaveValue('6');
    });

    it('should decrement the value by the `step` prop', async () => {
      renderFullNumberField({ defaultValue: 6, step: 2 });
      const input = screen.getByRole('textbox');
      await fireEvent.click(screen.getByLabelText('Decrease'));
      expect(input).toHaveValue('4');
    });

    it('should snap when decrementing to the nearest multiple of the `step` prop', async () => {
      renderFullNumberField({ defaultValue: 5, step: 2, snapOnStep: true });
      const input = screen.getByRole('textbox');
      await fireEvent.click(screen.getByLabelText('Decrease'));
      expect(input).toHaveValue('4');
    });

    it('advances by a step finer than 3 fraction digits', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();

      renderFullNumberField(
        { step: 0.0001, onValueChange },
        { valueMode: 'controlled-self', initialValue: 0 },
      );
      const input = screen.getByRole('textbox');
      const increase = screen.getByLabelText('Increase');

      await user.click(increase);
      expect(onValueChange.mock.lastCall?.[0]).toBe(0.0001);
      expect(input).toHaveValue('0');

      await user.click(increase);
      expect(onValueChange.mock.lastCall?.[0]).toBe(0.0002);
      expect(input).toHaveValue('0');
    });

    it('cleans binary floating point noise introduced by stepping', async () => {
      const onValueChange = vi.fn();

      renderFullNumberField({ defaultValue: 0.7, step: 0.1, onValueChange });

      await fireEvent.click(screen.getByLabelText('Increase'));

      expect(onValueChange.mock.lastCall?.[0]).toBe(0.8);
    });

    it('preserves large fractional values when stepping cleanup would be too coarse', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();

      renderFullNumberField(
        { step: 0.1, onValueChange },
        { valueMode: 'controlled-self', initialValue: 100000000000000.1 },
      );

      await user.click(screen.getByLabelText('Increase'));

      // 100000000000000.1 + 0.1 === 100000000000000.19 in binary floating point.
      expect(onValueChange.mock.lastCall?.[0]).toBe(100000000000000.2);
    });

    it.each([
      { name: 'from one tenth', start: 0.1, expected: [0.1000000000000001, 0.1000000000000002] },
      { name: 'from one quarter', start: 0.25, expected: [0.2500000000000001, 0.2500000000000002] },
    ])('preserves consecutive tiny steps $name', async ({ start, expected }) => {
      const onValueChange = vi.fn();

      renderFullNumberField({ defaultValue: start, step: 1e-16, onValueChange });

      const increase = screen.getByLabelText('Increase');
      await fireEvent.click(increase);
      await fireEvent.click(increase);

      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(expected);
    });

    describe.each([
      { name: 'with snapping', snapOnStep: true },
      { name: 'without snapping', snapOnStep: false },
    ])('controlled keyboard stepping $name', ({ snapOnStep }) => {
      it.each([
        {
          name: 'increment from a computed price',
          start: 0.1 + 0.7,
          props: { step: 0.1 },
          key: '{ArrowUp}',
          snapped: 0.9,
          unsnapped: 0.9,
        },
        {
          name: 'decrement from a computed price',
          start: 7 * 0.1,
          props: { step: 0.1 },
          key: '{ArrowDown}',
          snapped: 0.6,
          unsnapped: 0.6,
        },
        {
          name: 'small step from a computed fraction',
          start: 0.7 * 0.1,
          props: { step: 1, smallStep: 0.01 },
          key: '{Alt>}{ArrowUp}{/Alt}',
          snapped: 0.08,
          unsnapped: 0.08,
        },
        {
          name: 'large step with explicit rounding',
          start: 0.1 + 0.7,
          props: {
            step: 0.01,
            largeStep: 0.1,
            format: { maximumFractionDigits: 2, roundingMode: 'floor' } as Intl.NumberFormatOptions,
          },
          key: '{Shift>}{ArrowUp}{/Shift}',
          snapped: 0.9,
          unsnapped: 0.9,
        },
        {
          name: 'deliberately off-grid start',
          start: 0.71,
          props: { step: 0.1 },
          key: '{ArrowDown}',
          snapped: 0.7,
          unsnapped: 0.61,
        },
        {
          name: 'offset grid',
          start: 0.72,
          props: { min: 0.05, step: 0.1 },
          key: '{ArrowDown}',
          snapped: 0.65,
          unsnapped: 0.62,
        },
        {
          name: 'computed minimum',
          start: 0.08,
          props: { min: 0.7 * 0.1, step: 0.01 },
          key: '{ArrowUp}',
          snapped: 0.09,
          unsnapped: 0.09,
        },
        {
          name: 'non-aligned bound with out-of-range entry allowed',
          start: 0.1 + 0.7,
          props: { max: 0.85, allowOutOfRange: true, step: 0.1 },
          key: '{ArrowUp}',
          snapped: 0.85,
          unsnapped: 0.85,
        },
        {
          name: 'meaningful digits beyond the step precision',
          start: 0.1000000000000001,
          props: { step: 0.1 },
          key: '{ArrowUp}',
          snapped: 0.2,
          unsnapped: 0.2000000000000001,
        },
      ])('$name', async ({ start, props, key, snapped, unsnapped }) => {
        const change = vi.fn();
        const commit = vi.fn();
        const user = userEvent.setup();

        renderFullNumberField(
          {
            ...props,
            name: 'amount',
            snapOnStep,
            onValueChange: (next) => change(next),
            onValueCommitted: commit,
          },
          {
            valueMode: 'controlled-self',
            initialValue: start,
            withNativeForm: true,
            nativeFormTestId: 'form',
          },
        );

        const input = screen.getByRole('textbox');
        const form = screen.getByTestId<HTMLFormElement>('form');
        expect(new FormData(form).get('amount')).toBe(String(start));

        await user.click(input);
        await user.keyboard(key);

        const expected = snapOnStep ? snapped : unsnapped;
        expect(change.mock.calls).toEqual([[expected]]);
        expect(commit.mock.lastCall?.[0]).toBe(expected);
        expect(input).toHaveValue(new Intl.NumberFormat(undefined, props.format).format(expected));
        expect(new FormData(form).get('amount')).toBe(String(expected));
      });
    });

    it('cleans cancellation noise when a step leaves a much smaller value', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 10.1, step: 10, onValueChange });

      await fireEvent.click(screen.getByLabelText('Decrease'));
      expect(onValueChange.mock.lastCall?.[0]).toBe(0.1);
    });

    it('keeps a small difference when the previous value has more than 15 significant digits', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        defaultValue: 100000.00000000006,
        step: 100000,
        onValueChange,
      });

      await fireEvent.click(screen.getByLabelText('Decrease'));
      expect(onValueChange.mock.lastCall?.[0]).toBe(5.82076609134674e-11);
    });

    it('cleans cancellation noise when snapping to a step grid based at `min`', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        defaultValue: -0.1,
        min: -0.3,
        step: 0.1,
        snapOnStep: true,
        onValueChange,
      });

      await fireEvent.click(screen.getByLabelText('Increase'));
      expect(onValueChange.mock.lastCall?.[0]).toBe(0);
    });

    it('advances on consecutive steps when snapping to a grid based at a distant `min`', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        name: 'amount',
        defaultValue: 0,
        min: -10_000_000,
        step: 0.01,
        snapOnStep: true,
        onValueChange,
      });

      const increase = screen.getByLabelText('Increase');
      await fireEvent.click(increase);
      await fireEvent.click(increase);

      expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([0.01, 0.02]);
      expect(
        document.querySelector<HTMLInputElement>('input[type="number"][name="amount"]')?.value,
      ).toBe('0.02');
    });

    it('increments a price calculated by subtraction from its displayed cent', async () => {
      const change = vi.fn();
      const commit = vi.fn();
      const start = 19.99 - 19.95;
      const user = userEvent.setup();

      renderFullNumberField(
        {
          name: 'price',
          defaultValue: start,
          step: 0.01,
          snapOnStep: true,
          onValueChange: change,
          onValueCommitted: commit,
        },
        { withNativeForm: true, nativeFormTestId: 'form' },
      );

      const input = screen.getByRole('textbox');
      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(input).toHaveValue(new Intl.NumberFormat().format(0.04));
      expect(new FormData(form).get('price')).toBe(String(start));

      await user.click(input);
      await user.keyboard('{ArrowUp}');

      expect(change.mock.lastCall?.[0]).toBe(0.05);
      expect(commit.mock.lastCall?.[0]).toBe(0.05);
      expect(new FormData(form).get('price')).toBe('0.05');
    });

    it('advances when dividing by the step lands just short of a tick', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        defaultValue: 16384,
        min: 0,
        step: 0.01,
        snapOnStep: true,
        onValueChange,
      });

      await fireEvent.click(screen.getByLabelText('Increase'));
      expect(onValueChange.mock.lastCall?.[0]).toBe(16384.01);
    });
  });

  describe('prop: format', () => {
    const clipboardCases: {
      name: string;
      locale: string;
      display?: Intl.NumberFormatOptions;
      source?: Intl.NumberFormatOptions;
      amount?: number;
    }[] = [
      { name: 'comma grouping', locale: 'en-US' },
      {
        name: 'a percentage with one thousands group',
        locale: 'de-DE',
        display: { style: 'percent' },
        source: { style: 'percent' },
        amount: 12.34,
      },
      { name: 'space grouping', locale: 'fr-FR' },
      { name: 'apostrophe grouping', locale: 'de-CH' },
      { name: 'scientific display', locale: 'en-US', display: { notation: 'scientific' } },
      { name: 'engineering display', locale: 'fr-FR', display: { notation: 'engineering' } },
      { name: 'compact display', locale: 'de-CH', display: { notation: 'compact' } },
      {
        name: 'a plain Belgian amount with English currency formatting',
        locale: 'en-BE',
        display: { style: 'currency', currency: 'EUR' },
      },
      {
        name: 'a Belgian currency amount with English formatting',
        locale: 'en-BE',
        display: { style: 'currency', currency: 'EUR' },
        source: { style: 'currency', currency: 'EUR' },
      },
      {
        name: 'a plain Austrian amount in a currency field',
        locale: 'de-AT',
        display: { style: 'currency', currency: 'EUR' },
      },
      {
        name: 'an Austrian currency amount',
        locale: 'de-AT',
        display: { style: 'currency', currency: 'EUR' },
        source: { style: 'currency', currency: 'EUR' },
      },
      {
        name: 'Cape Verdean monetary cents',
        locale: 'pt-CV',
        display: { style: 'currency', currency: 'CVE' },
        source: { style: 'currency', currency: 'CVE' },
      },
      {
        name: 'a native amount with a numbering-system override',
        locale: 'bn-BD-u-nu-beng',
        display: { style: 'currency', currency: 'EUR', numberingSystem: 'arab' },
      },
    ];

    it.each(clipboardCases)(
      'pastes and submits $name with grouping disabled',
      async ({ locale, source, display, amount = 12345.67 }) => {
        const onValueChange = vi.fn();
        const onValueCommitted = vi.fn();
        const format = { ...display, useGrouping: false };
        const user = userEvent.setup();

        renderFullNumberField(
          {
            name: 'amount',
            locale,
            format,
            onValueChange,
            onValueCommitted,
          },
          { withNativeForm: true, nativeFormTestId: 'form' },
        );

        const input = screen.getByRole('textbox');
        await user.click(input);
        pasteText(input, new Intl.NumberFormat(locale, source).format(amount));
        expect(onValueChange.mock.lastCall?.[0]).toBe(amount);

        await user.tab();
        expect(input).toHaveValue(new Intl.NumberFormat(locale, format).format(amount));
        expect(onValueCommitted.mock.lastCall?.[0]).toBe(amount);
        expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('amount')).toBe(
          String(amount),
        );
      },
    );

    it('accepts either Swiss grouping apostrophe while editing with grouping disabled', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      renderFullNumberField({
        locale: 'de-CH',
        format: { useGrouping: false },
        onValueChange,
      });
      const input = screen.getByRole('textbox');
      await user.type(input, "1'234’567");
      expect(input).toHaveValue("1'234’567");
      expect(onValueChange.mock.lastCall?.[0]).toBe(1234567);
    });

    it('commits a typed comma group and dot decimal in a comma-decimal locale with grouping disabled', async () => {
      const onValueCommitted = vi.fn();
      const format = { useGrouping: false };
      const user = userEvent.setup();
      renderFullNumberField({ locale: 'de-DE', format, onValueCommitted });
      const input = screen.getByRole('textbox');

      await user.click(input);
      await user.keyboard('1,234.56');
      expect(input).toHaveValue('1,234.56');

      await user.tab();
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(1234.56);
      expect(input).toHaveValue(new Intl.NumberFormat('de-DE', format).format(1234.56));
    });

    it('keeps the thousands when the fraction is deleted after a US decimal in de-DE', async () => {
      const onValueCommitted = vi.fn();
      const user = userEvent.setup();
      renderFullNumberField(
        {
          name: 'amount',
          locale: 'de-DE',
          format: { useGrouping: false },
          onValueCommitted,
        },
        { withNativeForm: true, nativeFormTestId: 'form' },
      );
      const input = screen.getByRole('textbox');
      const form = screen.getByTestId<HTMLFormElement>('form');
      await user.type(input, '100,000.00');
      expect(new FormData(form).get('amount')).toBe('100000');

      await user.keyboard('{Backspace}{Backspace}');
      expect(input).toHaveValue('100,000.');
      await user.tab();

      expect(onValueCommitted.mock.lastCall?.[0]).toBe(100000);
      expect(new FormData(form).get('amount')).toBe('100000');
    });

    it.each([
      { locale: 'de-DE', text: '1 234,56' },
      { locale: 'fr-FR', text: '1 234,56' },
      { locale: 'en-US', text: new Intl.NumberFormat('fr-FR').format(1234.56) },
    ])('submits the space-grouped paste "$text" in $locale', async ({ locale, text }) => {
      const user = userEvent.setup();
      renderFullNumberField(
        { defaultValue: 5, name: 'amount', locale },
        { withNativeForm: true, nativeFormTestId: 'form' },
      );
      const input = screen.getByRole<HTMLInputElement>('textbox');
      const form = screen.getByTestId<HTMLFormElement>('form');
      await user.click(input);
      input.select();
      pasteText(input, text);

      expect(input).toHaveValue(text);
      expect(new FormData(form).get('amount')).toBe('1234.56');

      await user.tab();
      expect(input).toHaveValue(new Intl.NumberFormat(locale).format(1234.56));
    });

    it('updates both input form owners when `form` changes or is removed', async () => {
      const hiddenInput: { current: HTMLInputElement | null | undefined } = { current: null };
      const onInputRef = (el: HTMLInputElement | null | undefined) => {
        hiddenInput.current = el;
      };
      const { rerender } = render(NumberFieldFormOwnershipHost, {
        scenario: 'dynamic',
        form: 'first-form',
        onInputRef,
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');
      expect(input.form).toBe(screen.getByTestId('first-form'));
      expect(hiddenInput.current?.form).toBe(input.form);

      await rerender({
        scenario: 'dynamic',
        form: 'second-form',
        onInputRef,
      });
      expect(input.form).toBe(screen.getByTestId('second-form'));
      expect(hiddenInput.current?.form).toBe(input.form);

      await rerender({
        scenario: 'dynamic',
        form: undefined,
        onInputRef,
      });
      expect(input.form).toBe(screen.getByTestId('parent-form'));
      expect(hiddenInput.current?.form).toBe(input.form);
    });

    it('uses zero-size pinned hidden input without a name and grows it to 1px on invalid', async () => {
      renderFullNumberField({});
      const hiddenInput = document.querySelector<HTMLInputElement>('input[type="number"]');
      expect(hiddenInput).not.toBeNull();
      expect(hiddenInput!.style.width).toBe('0px');
      expect(hiddenInput!.style.height).toBe('0px');

      await fireEvent.invalid(hiddenInput!);
      expect(hiddenInput!.style.width).toBe('1px');
      expect(hiddenInput!.style.height).toBe('1px');
    });
    it('reformats the visible text when the format prop changes at the same value', async () => {
      const { rerender } = renderFullNumberField(
        {},
        { valueMode: 'controlled-prop', controlledValue: 1000 },
      );
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue(new Intl.NumberFormat().format(1000));

      await rerender({
        withGroup: true,
        withInput: true,
        withIncrement: true,
        withDecrement: true,
        withScrubArea: true,
        valueMode: 'controlled-prop',
        controlledValue: 1000,
        rootProps: { format: { style: 'currency', currency: 'USD' } },
      });
      expect(input).toHaveValue(
        new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(1000),
      );
    });

    it('should format the value using the provided options', () => {
      renderFullNumberField({
        defaultValue: 1000,
        format: { style: 'currency', currency: 'USD' },
      });
      const input = screen.getByRole('textbox');
      const expectedValue = new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
      }).format(1000);
      expect(input).toHaveValue(expectedValue);
    });

    it('reflects controlled value changes in the textbox', async () => {
      const user = userEvent.setup();
      renderFullNumberField(
        {},
        {
          valueMode: 'controlled-self',
          initialValue: 1,
          externalButtonValue: 1234,
          externalButtonLabel: 'set',
          externalButtonInsideRoot: false,
        },
      );
      const input = screen.getByRole('textbox');

      expect(input).toHaveValue('1');

      await user.click(screen.getByText('set'));
      expect(input).toHaveValue((1234).toLocaleString());
    });
  });

  describe('prop: allowWheelScrub', () => {
    it('does not scrub on wheel when disabled', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        defaultValue: 5,
        allowWheelScrub: true,
        disabled: true,
        onValueChange,
      });
      await fireEvent.wheel(screen.getByRole('textbox'), { deltaY: 1 });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not scrub on wheel when readOnly', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        defaultValue: 5,
        allowWheelScrub: true,
        readOnly: true,
        onValueChange,
      });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.wheel(input, { deltaY: 1 });
      expect(onValueChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('5');
    });

    it('should allow the user to scrub the input value with the mouse wheel', async () => {
      renderFullNumberField({ defaultValue: 5, allowWheelScrub: true });
      const input = screen.getByRole('textbox');
      input.focus();
      await fireEvent.wheel(input, { deltaY: 1 });
      expect(input).toHaveValue('4');
      await fireEvent.wheel(input, { deltaY: -1 });
      expect(input).toHaveValue('5');
    });

    it('should not allow the user to scrub the input value with the mouse wheel if `allowWheelScrub` is `false`', async () => {
      renderFullNumberField({ defaultValue: 5, allowWheelScrub: false });
      const input = screen.getByRole('textbox');
      input.focus();
      await fireEvent.wheel(input, { deltaY: 1 });
      expect(input).toHaveValue('5');
      await fireEvent.wheel(input, { deltaY: -5 });
      expect(input).toHaveValue('5');
    });

    it('does not scrub on wheel while pinch-zooming (ctrlKey)', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 5, allowWheelScrub: true, onValueChange });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.wheel(input, { deltaY: 1, ctrlKey: true });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not scrub on wheel when the input is not focused', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 5, allowWheelScrub: true, onValueChange });
      const input = screen.getByRole('textbox');

      await fireEvent.wheel(input, { deltaY: 1 });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not scrub on a horizontal wheel event, and lets it scroll the page', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({
        defaultValue: 5,
        allowWheelScrub: true,
        onValueChange,
        onValueCommitted,
      });
      const input = screen.getByRole('textbox');
      input.focus();

      expect(await fireEvent.wheel(input, { deltaY: 0, deltaX: 100 })).toBe(true);
      expect(await fireEvent.wheel(input, { deltaY: 0, deltaX: -100 })).toBe(true);
      expect(await fireEvent.wheel(input, { deltaY: -0.5, deltaX: 100 })).toBe(true);
      expect(await fireEvent.wheel(input, { deltaY: 0.5, deltaX: -100 })).toBe(true);
      expect(await fireEvent.wheel(input, { deltaY: 0, deltaX: 0 })).toBe(true);

      expect(input).toHaveValue('5');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onValueCommitted).not.toHaveBeenCalled();
    });

    it('scrubs on a vertical wheel event that carries horizontal noise', async () => {
      renderFullNumberField({ defaultValue: 5, allowWheelScrub: true });
      const input = screen.getByRole('textbox');
      input.focus();

      expect(await fireEvent.wheel(input, { deltaY: 1, deltaX: -0.5 })).toBe(false);
      expect(input).toHaveValue('4');

      expect(await fireEvent.wheel(input, { deltaY: -1, deltaX: 0.5 })).toBe(false);
      expect(input).toHaveValue('5');

      expect(await fireEvent.wheel(input, { deltaY: 1 })).toBe(false);
      expect(input).toHaveValue('4');
    });

    it('uses largeStep when shift is held and the browser swaps the wheel axis', async () => {
      renderFullNumberField({ defaultValue: 0, largeStep: 10, allowWheelScrub: true });
      const input = screen.getByRole('textbox');
      input.focus();

      expect(await fireEvent.wheel(input, { deltaY: 0, deltaX: -100, shiftKey: true })).toBe(false);
      expect(input).toHaveValue('10');

      expect(await fireEvent.wheel(input, { deltaY: 0, deltaX: 100, shiftKey: true })).toBe(false);
      expect(input).toHaveValue('0');

      expect(await fireEvent.wheel(input, { deltaY: 0.5, deltaX: -100, shiftKey: true })).toBe(
        false,
      );
      expect(input).toHaveValue('10');

      expect(await fireEvent.wheel(input, { deltaY: -0.5, deltaX: 100, shiftKey: true })).toBe(
        false,
      );
      expect(input).toHaveValue('0');
    });

    it('uses largeStep when shift is held during wheel', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({
        defaultValue: 0,
        largeStep: 10,
        allowWheelScrub: true,
        onValueChange,
      });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.wheel(input, { deltaY: -1, shiftKey: true });
      expect(onValueChange.mock.lastCall?.[0]).toBe(10);
    });

    it('calls onValueChange and onValueCommitted on wheel', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({
        defaultValue: 5,
        allowWheelScrub: true,
        onValueChange,
        onValueCommitted,
      });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.wheel(input, { deltaY: 1 });
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.lastCall?.[0]).toBe(4);
      expect(onValueCommitted.mock.calls.length).toBe(1);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(4);
      expect(onValueCommitted.mock.lastCall?.[1].reason).toBe(REASONS.wheel);

      await fireEvent.wheel(input, { deltaY: -1 });
      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.lastCall?.[0]).toBe(5);
      expect(onValueCommitted.mock.calls.length).toBe(2);
      expect(onValueCommitted.mock.lastCall?.[0]).toBe(5);

      await fireEvent.blur(input);
      expect(onValueCommitted.mock.calls.length).toBe(2);
    });

    it('does not commit when a wheel step is a no-op at the boundary', async () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderFullNumberField({
        defaultValue: 5,
        max: 5,
        allowWheelScrub: true,
        onValueChange,
        onValueCommitted,
      });
      const input = screen.getByRole('textbox');
      input.focus();

      await fireEvent.wheel(input, { deltaY: -1 });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(onValueCommitted).not.toHaveBeenCalled();
      expect(input).toHaveValue('5');
    });

    it('syncs the visible input value when using the mouse wheel after pasting', async () => {
      const onValueChange = vi.fn();

      renderFullNumberField({ defaultValue: 10, allowWheelScrub: true, onValueChange });

      const input = screen.getByRole('textbox') as HTMLInputElement;
      input.focus();

      input.select();
      pasteText(input, '20');

      expect(input).toHaveValue('20');
      expect(onValueChange.mock.lastCall?.[0]).toBe(20);

      await fireEvent.wheel(input, { deltaY: -1 });

      expect(onValueChange.mock.lastCall?.[0]).toBe(21);
      expect(input).toHaveValue('21');
    });
  });

  describe('Form', () => {
    it('triggers native HTML validation on submit', async () => {
      const user = userEvent.setup();
      renderFullNumberField(
        { required: true },
        {
          withForm: true,
          withField: true,
          fieldProps: { name: 'test', 'data-testid': 'field' },
          fieldErrors: [{ match: 'valueMissing', text: 'required', testId: 'error' }],
          withSubmitButton: true,
          submitLabel: 'Submit',
        },
      );

      const submit = screen.getByText('Submit');

      expect(screen.queryByTestId('error')).toBe(null);

      await user.click(submit);

      const error = screen.getByTestId('error');
      expect(error).toHaveTextContent('required');
    });

    it('focuses the input when the field receives an error from Form', async () => {
      const user = userEvent.setup();
      renderFullNumberField(
        { defaultValue: 1 },
        {
          withForm: true,
          formServerErrorOnSubmit: { quantity: 'server error' },
          withField: true,
          fieldProps: { name: 'quantity', 'data-testid': 'field' },
          fieldErrors: [{ testId: 'error' }],
          withSubmitButton: true,
          submitLabel: 'Submit',
        },
      );

      expect(screen.queryByTestId('error')).toBe(null);
      const submit = screen.getByText('Submit');
      await user.click(submit);

      const input = screen.getByRole('textbox');
      expect(input).toHaveFocus();
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('error')).toHaveTextContent('server error');
    });

    it('clears external errors on change', async () => {
      renderFullNumberField(
        { defaultValue: 1 },
        {
          withForm: true,
          formProps: { errors: { test: 'test' } },
          withField: true,
          fieldProps: { name: 'test', 'data-testid': 'field' },
          fieldErrors: [{ testId: 'error' }],
        },
      );

      const input = screen.getByRole('textbox');

      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByTestId('error')).toHaveTextContent('test');

      await fireEvent.input(input, { target: { value: '5' } });

      expect(input).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByTestId('error')).toBe(null);
    });

    it('revalidates immediately after form submission errors using increment button', async () => {
      const user = userEvent.setup();
      renderFullNumberField(
        { required: true },
        {
          withForm: true,
          withField: true,
          fieldProps: { name: 'quantity' },
          fieldErrors: [{ match: 'valueMissing', text: 'required', testId: 'error' }],
          withSubmitButton: true,
          submitLabel: 'Submit',
          submitTestId: 'submit',
        },
      );

      const submit = screen.getByTestId('submit');
      await user.click(submit);

      expect(screen.getByTestId('error')).toHaveTextContent('required');
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      const incrementButton = screen.getByLabelText('Increase');
      await user.click(incrementButton);

      expect(screen.queryByTestId('error')).toBe(null);
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('should handle browser autofill', async () => {
      const onValueChange = vi.fn();

      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { name: 'quantity' },
        rootProps: { onValueChange },
      });

      const input = screen.getByRole('textbox');
      const hiddenInput = document.querySelector('input[type="number"][name="quantity"]');

      expect(hiddenInput).not.toBe(null);
      await fireEvent.change(hiddenInput!, { target: { value: '42' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(42);
      expect(input).toHaveValue('42');
    });

    it('validates the parsed number when handling browser autofill', async () => {
      const validate = vi.fn((_value: unknown) => null);

      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { name: 'quantity', validationMode: 'onChange', validate },
      });

      const hiddenInput = document.querySelector('input[type="number"][name="quantity"]');

      expect(hiddenInput).not.toBe(null);
      await fireEvent.change(hiddenInput!, { target: { value: '42' } });

      expect(validate).toHaveBeenCalled();
      expect(validate.mock.calls.every(([value]: [unknown]) => value === 42)).toBe(true);
      expect(validate.mock.lastCall?.[0]).toBe(42);
    });

    it.each([
      { lockState: 'readOnly', ariaInvalid: 'true' },
      { lockState: 'disabled', ariaInvalid: null },
    ] as const)(
      'ignores hidden-input autofill when $lockState inside Field',
      async ({
        lockState,
        ariaInvalid,
      }: {
        lockState: 'readOnly' | 'disabled';
        ariaInvalid: string | null;
      }) => {
        const onValueChange = vi.fn();

        render(NumberFieldTestHost, {
          withForm: true,
          formProps: { errors: { quantity: 'test' } },
          withField: true,
          fieldProps: { name: 'quantity' },
          fieldErrors: [{ testId: 'error' }],
          rootProps: {
            defaultValue: 1,
            readOnly: lockState === 'readOnly',
            disabled: lockState === 'disabled',
            onValueChange,
          },
        });

        const input = screen.getByRole('textbox');
        const hiddenInput = document.querySelector(
          'input[type="number"][name="quantity"]',
        ) as HTMLInputElement;

        expect(hiddenInput).not.toBe(null);
        expect(screen.getByTestId('error')).toHaveTextContent('test');
        expect(input.getAttribute('aria-invalid')).toBe(ariaInvalid);

        await fireEvent.change(hiddenInput, { target: { value: '42' } });

        expect(onValueChange).not.toHaveBeenCalled();
        expect(input).toHaveValue('1');
        expect(screen.getByTestId('error')).toHaveTextContent('test');
      },
    );

    it.each([{ lockState: 'readOnly' }, { lockState: 'disabled' }] as const)(
      'ignores hidden-input autofill when $lockState outside Field',
      async ({ lockState }: { lockState: 'readOnly' | 'disabled' }) => {
        const onValueChange = vi.fn();

        render(NumberFieldTestHost, {
          rootProps: {
            name: 'quantity',
            defaultValue: 1,
            readOnly: lockState === 'readOnly',
            disabled: lockState === 'disabled',
            onValueChange,
          },
        });

        const input = screen.getByRole('textbox');
        const hiddenInput = document.querySelector(
          'input[type="number"][name="quantity"]',
        ) as HTMLInputElement;

        expect(hiddenInput).not.toBe(null);

        await fireEvent.change(hiddenInput, { target: { value: '42' } });

        expect(onValueChange).not.toHaveBeenCalled();
        expect(input).toHaveValue('1');
      },
    );
  });

  describe('Field', () => {
    it('[data-touched]', async () => {
      render(NumberFieldTestHost, { withField: true });

      const input = screen.getByRole<HTMLInputElement>('textbox');

      await fireEvent.focus(input);
      await fireEvent.blur(input);

      expect(input).toHaveAttribute('data-touched', '');
    });

    it('[data-dirty]', async () => {
      render(NumberFieldTestHost, { withField: true });

      const input = screen.getByRole<HTMLInputElement>('textbox');

      expect(input).not.toHaveAttribute('data-dirty');

      await fireEvent.input(input, { target: { value: '1' } });

      expect(input).toHaveAttribute('data-dirty', '');
    });

    describe('[data-filled]', () => {
      it('adds [data-filled] attribute when filled', async () => {
        render(NumberFieldTestHost, {
          withField: true,
          inputProps: { 'data-testid': 'input' },
        });

        const input = screen.getByTestId('input');

        expect(input).not.toHaveAttribute('data-filled');

        await fireEvent.input(input, { target: { value: '1' } });

        expect(input).toHaveAttribute('data-filled', '');

        await fireEvent.input(input, { target: { value: '' } });

        expect(input).not.toHaveAttribute('data-filled');
      });

      it('has [data-filled] attribute when already filled', async () => {
        render(NumberFieldTestHost, {
          withField: true,
          rootProps: { defaultValue: 1 },
          inputProps: { 'data-testid': 'input' },
        });

        const input = screen.getByTestId('input');

        expect(input).toHaveAttribute('data-filled');

        await fireEvent.input(input, { target: { value: '' } });

        expect(input).not.toHaveAttribute('data-filled');
      });
    });

    it('[data-filled]', async () => {
      render(NumberFieldTestHost, {
        withField: true,
        inputProps: { 'data-testid': 'input' },
      });

      const input = screen.getByTestId('input');

      expect(input).not.toHaveAttribute('data-focused');

      await fireEvent.focus(input);

      expect(input).toHaveAttribute('data-focused', '');

      await fireEvent.blur(input);

      expect(input).not.toHaveAttribute('data-focused');
    });

    it('adds [data-focused] attribute on every focus', async () => {
      render(NumberFieldTestHost, {
        withField: true,
        inputProps: { 'data-testid': 'input' },
      });

      const input = screen.getByTestId('input');

      await fireEvent.focus(input);
      expect(input).toHaveAttribute('data-focused', '');

      await fireEvent.blur(input);
      expect(input).not.toHaveAttribute('data-focused');

      await fireEvent.focus(input);
      expect(input).toHaveAttribute('data-focused', '');
    });

    describe('[data-focused] without a blur event', () => {
      it('is removed when the focused input becomes disabled', async () => {
        const { rerender } = render(NumberFieldTestHost, {
          withField: true,
          fieldProps: { 'data-testid': 'root' },
          rootProps: { disabled: false },
          inputProps: { 'data-testid': 'first' },
        });

        const input = screen.getByTestId('first');
        await fireEvent.focus(input);

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          withField: true,
          fieldProps: { 'data-testid': 'root' },
          rootProps: { disabled: true },
          inputProps: { 'data-testid': 'first' },
        });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
        expect(input).not.toHaveAttribute('data-focused');
      });

      it('is removed when the focused input unmounts', async () => {
        const { rerender } = render(NumberFieldTestHost, {
          withField: true,
          rootMounted: true,
          fieldProps: { 'data-testid': 'root' },
          inputProps: { 'data-testid': 'first' },
        });

        await fireEvent.focus(screen.getByTestId('first'));

        expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

        await rerender({
          withField: true,
          rootMounted: false,
          fieldProps: { 'data-testid': 'root' },
          inputProps: { 'data-testid': 'first' },
        });

        expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
      });
    });

    it('prop: validate', async () => {
      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { validationMode: 'onBlur', validate: () => 'error' },
        fieldErrors: [{ testId: 'error' }],
      });

      const input = screen.getByRole('textbox');

      expect(input).not.toHaveAttribute('aria-invalid');

      await fireEvent.focus(input);
      await fireEvent.blur(input);

      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    describe('prop: validationMode', () => {
      it('onSubmit', async () => {
        render(NumberFieldTestHost, {
          withForm: true,
          withField: true,
          fieldProps: {
            validate: (value: unknown) => (value === 1 ? 'custom error' : null),
          },
          rootProps: { required: true, 'data-testid': 'root' },
          inputProps: { 'data-testid': 'input' },
          fieldErrors: [
            { match: 'valueMissing', text: 'valueMissing error', testId: 'error' },
            { match: 'customError', testId: 'error' },
          ],
          withSubmitButton: true,
          submitLabel: 'submit',
        });

        const input = screen.getByRole('textbox');
        expect(input).not.toHaveAttribute('aria-invalid');

        await fireEvent.input(input, { target: { value: '1' } });
        await fireEvent.blur(input);
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);

        await fireEvent.input(input, { target: { value: '' } });
        await fireEvent.blur(input);
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);

        await fireEvent.click(screen.getByText('submit'));
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.queryByTestId('error')).toHaveTextContent('valueMissing error');
        expect(screen.getByTestId('root')).toHaveAttribute('data-invalid');
        expect(input).toHaveAttribute('data-invalid');

        await fireEvent.input(input, { target: { value: '2' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);
        expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
        expect(input).not.toHaveAttribute('data-invalid');
        expect(screen.getByTestId('root')).toHaveAttribute('data-valid');
        expect(input).toHaveAttribute('data-valid');

        await fireEvent.input(input, { target: { value: '1' } });
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.queryByTestId('error')).toHaveTextContent('custom error');

        await fireEvent.input(input, { target: { value: '3' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);

        await fireEvent.input(input, { target: { value: '' } });
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.queryByTestId('error')).toHaveTextContent('valueMissing error');
      });

      it('onChange', async () => {
        render(NumberFieldTestHost, {
          withField: true,
          fieldProps: {
            validationMode: 'onChange',
            validate: (value: unknown) => (value === 1 ? 'error' : null),
          },
          inputProps: { 'data-testid': 'input' },
        });

        const input = screen.getByTestId('input');

        expect(input).not.toHaveAttribute('aria-invalid');

        await fireEvent.input(input, { target: { value: '1' } });

        expect(input).toHaveAttribute('aria-invalid', 'true');
      });

      it('revalidates when the controlled value changes externally', async () => {
        const validateSpy = vi.fn((value: unknown) =>
          (value as number | null) === 5 ? 'error' : null,
        );

        render(NumberFieldTestHost, {
          valueMode: 'controlled-self',
          initialValue: null,
          externalButtonValue: 5,
          externalButtonLabel: 'Set externally',
          externalButtonInsideRoot: false,
          withField: true,
          fieldProps: {
            validationMode: 'onChange',
            validate: validateSpy,
            name: 'quantity',
          },
          inputProps: { 'data-testid': 'input' },
        });

        const input = screen.getByTestId('input');
        const toggle = screen.getByText('Set externally');

        expect(input).not.toHaveAttribute('aria-invalid');
        const initialCallCount = validateSpy.mock.calls.length;

        await fireEvent.click(toggle);

        expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
        expect(validateSpy.mock.lastCall?.[0]).toBe(5);
        expect(input).toHaveAttribute('aria-invalid', 'true');
      });

      it('onBlur', async () => {
        render(NumberFieldTestHost, {
          withField: true,
          fieldProps: {
            validationMode: 'onBlur',
            validate: (value: unknown) => (value === 1 ? 'error' : null),
          },
          rootProps: { required: true },
          inputProps: { 'data-testid': 'input' },
          fieldErrors: [{ testId: 'error' }],
        });

        const input = screen.getByTestId('input');
        expect(input).not.toHaveAttribute('aria-invalid');

        await fireEvent.input(input, { target: { value: '1' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        await fireEvent.blur(input);
        expect(input).toHaveAttribute('aria-invalid', 'true');

        await fireEvent.input(input, { target: { value: '2' } });
        expect(input).not.toHaveAttribute('aria-invalid');
        expect(screen.queryByTestId('error')).toBe(null);
      });
    });

    it('prevents form submission when the value does not match the step', async () => {
      const handleSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      render(NumberFieldTestHost, {
        withNativeForm: true,
        onNativeFormSubmit: handleSubmit,
        rootProps: { name: 'quantity', defaultValue: 0, min: 0, step: 0.1 },
        inputProps: { 'data-testid': 'input' },
        withSubmitButton: true,
        submitLabel: 'submit',
      });

      const input = screen.getByTestId('input');
      input.focus();

      await fireEvent.input(input, { target: { value: '0.11' } });
      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit.mock.calls.length).toBe(0);

      await fireEvent.input(input, { target: { value: '0.1' } });
      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit.mock.calls.length).toBe(1);
      expect(
        new FormData(handleSubmit.mock.calls[0]?.[0].target as HTMLFormElement).get('quantity'),
      ).toBe('0.1');
    });

    it('prevents Form/Field submission when the value does not match the step', async () => {
      const handleSubmit = vi.fn();
      render(NumberFieldTestHost, {
        withForm: true,
        formProps: { onFormSubmit: handleSubmit },
        withField: true,
        fieldProps: { name: 'quantity' },
        fieldErrors: [{ match: 'stepMismatch', text: 'step mismatch', testId: 'error' }],
        rootProps: { defaultValue: 0, min: 0, step: 0.1 },
        inputProps: { 'data-testid': 'input' },
        withSubmitButton: true,
        submitLabel: 'submit',
      });

      const input = screen.getByTestId('input');
      input.focus();

      expect(screen.queryByTestId('error')).toBe(null);

      await fireEvent.input(input, { target: { value: '0.11' } });
      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit.mock.calls.length).toBe(0);
      expect(screen.getByTestId('error')).toHaveTextContent('step mismatch');

      await fireEvent.input(input, { target: { value: '0.1' } });
      await fireEvent.click(screen.getByText('submit'));

      expect(handleSubmit.mock.calls.length).toBe(1);
      expect(handleSubmit.mock.calls[0]?.[0].quantity).toBe(0.1);
    });

    it('disables the input when disabled=true', () => {
      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { disabled: true },
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');
      expect(input).toHaveAttribute('disabled', '');
    });

    it('does not disable the input when disabled=false', () => {
      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { disabled: false },
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');
      expect(input).not.toHaveAttribute('disabled');
    });

    it('is validated with latest value when validationMode=onBlur', async () => {
      const validate = vi.fn(() => 'error');

      render(NumberFieldTestHost, {
        withForm: true,
        withField: true,
        fieldProps: { validationMode: 'onBlur', validate, name: 'quantity' },
        rootProps: { defaultValue: undefined },
      });

      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '1' } });
      await fireEvent.blur(input);

      expect(validate.mock.calls.length).toBe(1);
      expect(validate.mock.calls[0]).toEqual([1, { quantity: 1 }]);
    });

    it('is validated with clamped value when validationMode=onBlur', async () => {
      const validate = vi.fn(() => null);

      render(NumberFieldTestHost, {
        withForm: true,
        withField: true,
        fieldProps: { validationMode: 'onBlur', validate, name: 'quantity' },
        rootProps: { max: 10 },
      });

      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '1000' } });
      await fireEvent.blur(input);

      expect(validate.mock.calls.length).toBe(1);
      expect(validate.mock.calls[0]).toEqual([10, { quantity: 10 }]);
      expect(input).toHaveValue('10');
    });

    it('revalidates an external change after a blur that normalizes back to the current value', async () => {
      const validate = (value: unknown) => (value === 5 ? 'error' : null);
      const user = userEvent.setup();

      render(NumberFieldTestHost, {
        withForm: true,
        withField: true,
        fieldProps: { validationMode: 'onBlur', validate, name: 'quantity' },
        valueMode: 'controlled-self',
        initialValue: 5,
        externalButtonValue: 3,
        externalButtonLabel: 'external',
        externalButtonInsideRoot: false,
        rootProps: { max: 5 },
      });

      const input = screen.getByRole('textbox');

      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '9' } });
      await fireEvent.blur(input);
      expect(input).toHaveValue('5');
      expect(input).toHaveAttribute('aria-invalid', 'true');

      await user.click(screen.getByText('external'));
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('Field.Label', () => {
      render(NumberFieldTestHost, {
        withField: true,
        fieldLabel: true,
        fieldLabelTestId: 'label',
      });

      expect(screen.getByTestId('label')).toHaveAttribute('for', screen.getByRole('textbox').id);
    });

    it('Field.Description', () => {
      render(NumberFieldTestHost, {
        withField: true,
        fieldDescription: true,
        fieldDescriptionTestId: 'description',
        inputProps: { 'aria-describedby': 'external-description' },
      });

      expect(screen.getByRole('textbox')).toHaveAttribute(
        'aria-describedby',
        `external-description ${screen.getByTestId('description').id}`,
      );
    });
  });

  describe('prop: inputMode', () => {
    it('should set the inputMode to numeric', () => {
      renderFullNumberField();
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('inputmode', 'numeric');
    });
  });

  describe('hidden input', () => {
    function getHiddenInput() {
      const hiddenInput = document.querySelector<HTMLInputElement>(
        'input[aria-hidden][type=number]',
      );
      if (!hiddenInput) {
        throw new Error('Expected a hidden number input.');
      }
      return hiddenInput;
    }

    it('forwards focus to the visible input', async () => {
      renderFullNumberField({ defaultValue: 5 });

      await fireEvent.focus(getHiddenInput());

      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('places the caret at the end of the visible input when forwarding focus', async () => {
      renderFullNumberField({ defaultValue: 100 });

      const input = screen.getByRole<HTMLInputElement>('textbox');
      input.setSelectionRange(0, 0);

      await fireEvent.focus(getHiddenInput());

      expect(input).toHaveFocus();
      expect(input.selectionStart).toBe(input.value.length);
      expect(input.selectionEnd).toBe(input.value.length);
    });

    it('keeps a selection the consumer sets in onFocus when forwarding focus', async () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 100 },
        inputProps: {
          onfocus: (event: FocusEvent & { currentTarget: HTMLInputElement }) =>
            event.currentTarget.select(),
        },
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');

      await fireEvent.focus(getHiddenInput());

      expect(input).toHaveFocus();
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(input.value.length);
    });

    it('clears the value when autofill empties the hidden input', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 5, onValueChange });

      await fireEvent.change(getHiddenInput(), { target: { value: '' } });

      expect(screen.getByRole('textbox')).toHaveValue('');
      expect(onValueChange.mock.lastCall?.[0]).toBe(null);
    });

    it('applies an autofilled value to the visible input', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ onValueChange });

      await fireEvent.change(getHiddenInput(), { target: { value: '7' } });

      expect(screen.getByRole('textbox')).toHaveValue('7');
      expect(onValueChange.mock.lastCall?.[0]).toBe(7);
    });

    it('validates the autofilled value even when the change is canceled', async () => {
      const validate = vi.fn((_value: unknown) => null);

      renderFullNumberField(
        {
          onValueChange: (_value: number | null, details: NumberFieldRootChangeEventDetails) =>
            details.cancel(),
        },
        {
          withField: true,
          fieldProps: { validate, validationMode: 'onChange' },
        },
      );

      await fireEvent.change(getHiddenInput(), { target: { value: '7' } });

      expect(screen.getByRole('textbox')).toHaveValue('');
      expect(validate.mock.lastCall?.[0]).toBe(7);
    });
  });

  describe('integration: exotic inputs and IME', () => {
    it('accepts Persian digit keyboard input', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );
      const input = screen.getByRole('textbox');

      await user.type(input, '۱۲۳');

      expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(123);
    });

    it.each([
      ['Persian', '۱۲۳', 123],
      ['Arabic-Indic', '١٢٣', 123],
      ['fullwidth', '１２３', 123],
      ['Han', '一二三', 123],
    ] as const)(
      'pastes %s numerals through the input contract',
      (_label: string, text: string, value: number) => {
        const onValueChange = vi.fn();
        renderFullNumberField({ defaultValue: 0, onValueChange });
        const input = screen.getByRole('textbox') as HTMLInputElement;

        input.focus();
        input.select();
        pasteText(input, text);

        expect(input).toHaveValue(text);
        expect(onValueChange.mock.lastCall?.[0]).toBe(value);
        expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.inputPaste);
      },
    );

    it('rejects invalid pasted characters without changing the value contract', () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 12, onValueChange });
      const input = screen.getByRole('textbox') as HTMLInputElement;

      input.focus();
      input.select();
      pasteText(input, 'abc');

      expect(input).toHaveValue('12');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('parses Persian digits and separators via change events', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '۱۲٫۳۴' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(12.34);
    });

    it('parses Persian digits with Arabic group/decimal separators', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '۱۲٬۳۴۵٫۶۷' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(12345.67);
    });

    it('parses fullwidth digits and punctuation', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '１，２３４．５６' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1234.56);
    });

    it('parses percent and permille signs in exotic forms when formatted as percent', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { format: { style: 'percent' }, onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '١٢٪' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(0.12);

      await fireEvent.input(input, { target: { value: '12؉' } });
      expect(onValueChange.mock.calls.length).toBe(2);
      expect(onValueChange.mock.calls[1]?.[0]).toBe(0.012);
    });

    it('ignores percent and permille symbols when not formatted as percent', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ onValueChange });

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '12' } });
      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(12);

      await fireEvent.input(input, { target: { value: '12%' } });
      await fireEvent.input(input, { target: { value: '12‰' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(input).toHaveValue('12');
    });

    it('parses trailing unicode minus', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '1234−' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(-1234);
    });

    it('treats parentheses negatives as invalid input', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '(1,234.5)' } });

      expect(onValueChange.mock.calls.length).toBe(0);
      expect(input).toHaveValue('');
    });

    it('collapses extra dots from mixed-locale inputs', async () => {
      const onValueChange = vi.fn();
      renderFullNumberField(
        { onValueChange },
        { valueMode: 'controlled-self', initialValue: null },
      );

      const input = screen.getByRole('textbox');
      await fireEvent.input(input, { target: { value: '1.234.567.89' } });

      expect(onValueChange.mock.calls.length).toBe(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe(1234567.89);
    });

    it('allows composition key events (IME) without preventing default', async () => {
      renderFullNumberField();

      const input = screen.getByRole('textbox');
      input.focus();

      expect(await fireEvent.keyDown(input, { key: 'a', keyCode: 229 })).toBe(true);
    });
  });

  describe('pasting at the caret', () => {
    it('ignores a paste that does not parse to a number', () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 1, onValueChange });
      const input = screen.getByRole('textbox') as HTMLInputElement;

      input.focus();
      input.select();
      pasteText(input, 'abc');

      expect(input).toHaveValue('1');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not paste into a readOnly field', () => {
      renderFullNumberField({ defaultValue: 1, readOnly: true });
      const input = screen.getByRole('textbox') as HTMLInputElement;

      input.focus();
      input.select();
      pasteText(input, '9');

      expect(input).toHaveValue('1');
    });

    it('inserts pasted text at the caret instead of replacing the whole value', () => {
      const onValueChange = vi.fn();
      renderFullNumberField({ defaultValue: 123, onValueChange });
      const input = screen.getByRole('textbox') as HTMLInputElement;

      input.focus();
      input.setSelectionRange(3, 3);
      pasteText(input, '5');

      expect(input).toHaveValue('1235');
      expect(onValueChange.mock.lastCall?.[0]).toBe(1235);
    });

    it('replaces the selected range when pasting over a selection', () => {
      renderFullNumberField({ defaultValue: 123 });
      const input = screen.getByRole('textbox') as HTMLInputElement;

      input.focus();
      input.setSelectionRange(1, 2);
      pasteText(input, '9');

      expect(input).toHaveValue('193');
    });

    it('keeps the caret just after the pasted text', () => {
      renderFullNumberField({ defaultValue: 123 });
      const input = screen.getByRole('textbox') as HTMLInputElement;

      input.focus();
      input.setSelectionRange(1, 2);
      pasteText(input, '9');

      expect(input).toHaveValue('193');
      expect(input.selectionStart).toBe(2);
      expect(input.selectionEnd).toBe(2);
    });
  });

  it('should allow navigation keys and not prevent their default behavior', async () => {
    renderFullNumberField();
    const input = screen.getByRole('textbox') as HTMLInputElement;
    input.focus();
    await fireEvent.input(input, { target: { value: '123' } });

    const navigateKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'];
    for (const key of navigateKeys) {
      expect(await fireEvent.keyDown(input, { key })).toBe(true);
    }
  });

  it('does not prevent native caret movement for Home/End without min/max', async () => {
    renderFullNumberField({ defaultValue: 5 });
    const input = screen.getByRole('textbox') as HTMLInputElement;
    input.focus();

    for (const key of ['Home', 'End']) {
      expect(await fireEvent.keyDown(input, { key })).toBe(true);
    }
    expect(input).toHaveValue('5');
  });

  it('does not swallow non-printing keys it does not handle', async () => {
    renderFullNumberField({ defaultValue: 5 });
    const input = screen.getByRole('textbox') as HTMLInputElement;
    input.focus();

    for (const key of ['PageUp', 'PageDown', 'Insert', 'F5']) {
      expect(await fireEvent.keyDown(input, { key })).toBe(true);
    }
  });

  describe('prop: locale', () => {
    it('should set the locale of the input', () => {
      renderFullNumberField({ defaultValue: 1000.5, locale: 'de-DE' });
      const input = screen.getByRole('textbox');

      const expectedValue = new Intl.NumberFormat('de-DE').format(1000.5);
      expect(input).toHaveValue(expectedValue);
    });

    it('should use the default locale if no locale is provided', () => {
      renderFullNumberField({ defaultValue: 1000.5 });
      const input = screen.getByRole('textbox');
      const expectedValue = new Intl.NumberFormat().format(1000.5);
      expect(input).toHaveValue(expectedValue);
    });

    it('should handle locales using space as the thousands separator', async () => {
      renderFullNumberField({ defaultValue: 12345.5, locale: 'pl' });

      const input = screen.getByRole('textbox');
      const expectedValue = new Intl.NumberFormat('pl').format(12345.5);
      expect(input).toHaveValue(expectedValue);

      const incrementButton = screen.getByLabelText('Increase');
      await fireEvent.click(incrementButton);

      const newExpectedValue = new Intl.NumberFormat('pl').format(12346.5);
      expect(input).toHaveValue(newExpectedValue);
    });
  });
});
