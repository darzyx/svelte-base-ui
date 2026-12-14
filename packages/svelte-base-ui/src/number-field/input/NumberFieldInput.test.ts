import { expect, vi, describe, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { NumberField } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { REASONS } from '../../internals/reasons.js';
import { clearLoggedMessages } from '../../utils/log.js';
import type { NumberFieldRootChangeEventDetails } from '../types.js';
import type { NumberFormatOptionsWithRounding } from '../utils/validate.js';
import NumberFieldTestHost from '../__fixtures__/NumberFieldTestHost.svelte';
import { pasteWithError } from '../__fixtures__/testUtils.js';

describe('<NumberField.Input />', () => {
  describeConformance(NumberField.Input, () => ({
    refInstanceof: HTMLInputElement,
    wrapper: NumberField.Root,
  }));

  it('throws a descriptive error when rendered outside <NumberField.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => render(NumberField.Input)).toThrow(
        'Base UI: NumberFieldRootContext is missing. NumberField parts must be placed within <NumberField.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('has textbox role', () => {
    render(NumberFieldTestHost, {});
    expect(screen.queryByRole('textbox')).not.toBe(null);
  });

  it('should not allow non-numeric characters on change', async () => {
    render(NumberFieldTestHost, {});
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: 'abc' } });
    expect(input).toHaveValue('');
  });

  it('should not allow non-numeric characters on keydown', async () => {
    render(NumberFieldTestHost, {});
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.keyDown(input, { key: 'a' });
    expect(input).toHaveValue('');
  });

  it('should allow numeric characters on change', async () => {
    render(NumberFieldTestHost, {});
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: '123' } });
    expect(input).toHaveValue('123');
  });

  it('should increment on keydown ArrowUp', async () => {
    render(NumberFieldTestHost, { rootProps: { defaultValue: 0 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveValue('1');
  });

  it('should decrement on keydown ArrowDown', async () => {
    render(NumberFieldTestHost, { rootProps: { defaultValue: 0 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveValue('-1');
  });

  it('should set the value to min on keydown Home', async () => {
    render(NumberFieldTestHost, { rootProps: { min: -10, max: 10 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.keyDown(input, { key: 'Home' });
    expect(input).toHaveValue('-10');
  });

  it('should set the value to max on keydown End', async () => {
    render(NumberFieldTestHost, { rootProps: { min: -10, max: 10 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.keyDown(input, { key: 'End' });
    expect(input).toHaveValue('10');
  });

  it('uses smallStep and snapOnStep when holding Alt with ArrowUp/ArrowDown', async () => {
    render(NumberFieldTestHost, {
      rootProps: { defaultValue: 0.15, smallStep: 0.1, snapOnStep: true },
    });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
    expect(input).toHaveValue(new Intl.NumberFormat().format(0.3));
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    expect(input).toHaveValue(new Intl.NumberFormat().format(0.2));
  });

  it('advances by a smallStep finer than 3 fraction digits', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: 0,
      rootProps: { smallStep: 0.0001, onValueChange },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    await fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.0001);
    expect(input).toHaveValue('0');
  });

  it('increments with keyboard from numeric state, not rounded display text', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      rootProps: { defaultValue: 1.23456, onValueChange },
    });

    const input = screen.getByRole('textbox');
    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();
    await fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(onValueChange.mock.lastCall?.[0]).toBe(2.23456);
  });

  it('decrements with keyboard from numeric state, not rounded display text', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      rootProps: { defaultValue: 1.23456, onValueChange },
    });

    const input = screen.getByRole('textbox');
    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();
    await fireEvent.keyDown(input, { key: 'ArrowDown' });

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.23456);
  });

  it('increments with keyboard from numeric state after a no-edit blur cycle', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: null,
      rootProps: { onValueChange },
    });
    const input = screen.getByRole('textbox');

    input.focus();
    await user.keyboard('1.23456');
    await fireEvent.blur(input);
    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();
    await fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(onValueChange.mock.lastCall?.[0]).toBe(2.23456);
  });

  it('steps keyboard from dirty input text when the controlled value lags onValueChange', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: 0,
      rootProps: { onValueChange },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    await fireEvent.input(input, { target: { value: '1.5' } });
    expect(onValueChange.mock.lastCall?.[0]).toBe(1.5);

    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onValueChange.mock.lastCall?.[0]).toBe(2.5);
  });

  it('does not commit a stale value when a synced keyboard step is canceled after an external change', async () => {
    const onValueCommitted = vi.fn();
    let cancelNextChange = false;

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: 0,
      externalButtonValue: 10,
      rootProps: {
        onValueChange: (_val: number | null, details: NumberFieldRootChangeEventDetails) => {
          if (cancelNextChange) {
            details.cancel();
          }
        },
        onValueCommitted,
      },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onValueCommitted.mock.calls.length).toBe(1);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(1);

    await fireEvent.click(screen.getByText('external'));

    cancelNextChange = true;
    await fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(onValueCommitted.mock.calls.length).toBe(1);
  });

  it('keeps dirty-input authority after a non-mutating key so the next keyboard step uses dirty text', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: 0,
      rootProps: { onValueChange },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    await fireEvent.input(input, { target: { value: '1.5' } });
    await fireEvent.keyDown(input, { key: 'ArrowLeft' });
    await fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(onValueChange.mock.lastCall?.[0]).toBe(2.5);
  });

  it('keeps dirty-input authority after a non-mutating key so a button step uses dirty text', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: 0,
      rootProps: { onValueChange },
      withIncrement: true,
    });

    const input = screen.getByRole('textbox');
    input.focus();

    await fireEvent.input(input, { target: { value: '1.5' } });
    await fireEvent.keyDown(input, { key: 'ArrowLeft' });
    await fireEvent.click(screen.getByLabelText('Increase'));

    expect(onValueChange.mock.lastCall?.[0]).toBe(2.5);
  });

  it('commits dirty text on blur after a cursor key when the controlled value does not mirror it', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: 0,
      rootProps: { onValueChange },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    await fireEvent.input(input, { target: { value: '5' } });
    expect(onValueChange.mock.lastCall?.[0]).toBe(5);

    await fireEvent.keyDown(input, { key: 'ArrowLeft' });
    onValueChange.mockClear();
    await fireEvent.blur(input);
    expect(onValueChange.mock.lastCall?.[0]).toBe(5);
  });

  it('allows unicode plus/minus, permille and fullwidth digits on keydown when formatted as percent', () => {
    render(NumberFieldTestHost, {
      rootProps: { format: { style: 'percent' } },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    function dispatchKey(key: string) {
      const evt = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      return input.dispatchEvent(evt);
    }

    expect(dispatchKey('−')).toBe(true);
    expect(dispatchKey('＋')).toBe(true);
    expect(dispatchKey('‰')).toBe(true);
    expect(dispatchKey('１')).toBe(true);
  });

  it('blocks percent and permille symbols on keydown when not formatted as percent', () => {
    render(NumberFieldTestHost, {});

    const input = screen.getByRole('textbox');
    input.focus();

    function dispatchKey(key: string) {
      const evt = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      return input.dispatchEvent(evt);
    }

    expect(dispatchKey('%')).toBe(false);
    expect(dispatchKey('‰')).toBe(false);
  });

  it('applies locale-aware decimal/group gating (de-DE)', async () => {
    render(NumberFieldTestHost, {
      rootProps: { locale: 'de-DE' },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    const dispatchKey = (key: string) => {
      const evt = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      return input.dispatchEvent(evt);
    };

    expect(dispatchKey(',')).toBe(true);
    await fireEvent.input(input, { target: { value: '1,' } });
    expect(input).toHaveValue('1,');

    expect(dispatchKey(',')).toBe(false);

    expect(dispatchKey('.')).toBe(true);
    await fireEvent.input(input, { target: { value: '1.,' } });
    expect(dispatchKey('.')).toBe(true);
  });

  it('allows space key when locale uses space-like grouping (pl-PL)', async () => {
    render(NumberFieldTestHost, {
      rootProps: { locale: 'pl-PL' },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    const dispatchKey = (key: string) => {
      const evt = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      return input.dispatchEvent(evt);
    };

    expect(dispatchKey(' ')).toBe(true);

    await fireEvent.input(input, { target: { value: '1 234' } });
    expect(input).toHaveValue('1 234');
  });

  it('commits formatted value only on blur', async () => {
    render(NumberFieldTestHost, {});
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: '1234' } });
    expect(input).toHaveValue('1234');
    await fireEvent.blur(input);
    expect(input).toHaveValue((1234).toLocaleString());
  });

  it('should commit validated number on blur (min)', async () => {
    render(NumberFieldTestHost, { rootProps: { min: 0 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: '-1' } });
    expect(input).toHaveValue('-1');
    await fireEvent.blur(input);
    expect(input).toHaveValue('0');
  });

  it('should commit validated number on blur (max)', async () => {
    render(NumberFieldTestHost, { rootProps: { max: 0 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: '1' } });
    expect(input).toHaveValue('1');
    await fireEvent.blur(input);
    expect(input).toHaveValue('0');
  });

  it('should not snap number to step on blur', async () => {
    render(NumberFieldTestHost, { rootProps: { step: 0.5, snapOnStep: true } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: '1.3' } });
    expect(input).toHaveValue('1.3');
    await fireEvent.blur(input);
    expect(input).toHaveValue((1.3).toLocaleString());
  });

  it('should commit validated number on blur (step and min)', async () => {
    render(NumberFieldTestHost, { rootProps: { min: 2, step: 2 } });
    const input = screen.getByRole('textbox');
    input.focus();
    await fireEvent.input(input, { target: { value: '3' } });
    expect(input).toHaveValue('3');
    await fireEvent.blur(input);
    expect(input).toHaveValue('3');
  });

  it('should preserve default formatting on first blur after external value change', async () => {
    const onValueChange = vi.fn();

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { onValueChange },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.23456,
      rootProps: { onValueChange },
    });

    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();
    input.blur();

    expect(input).toHaveValue((1.23456).toLocaleString());
    expect(onValueChange.mock.calls.length).toBe(0);
  });

  it('should update input value after increment/decrement followed by external value change', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: 0,
      externalButtonValue: 1.23456,
      rootProps: { onValueChange },
      withIncrement: true,
      withDecrement: true,
    });

    const input = screen.getByRole('textbox');
    const incrementButton = screen.getByLabelText('Increase');

    expect(input).toHaveValue('0');

    await user.click(incrementButton);

    expect(input).toHaveValue('1');
    expect(onValueChange.mock.calls.length).toBe(1);

    await user.click(screen.getByText('external'));

    expect(input).toHaveValue((1.23456).toLocaleString());
  });

  it('should update input value after decrement followed by external value change', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: 5,
      externalButtonValue: 2.98765,
      rootProps: { onValueChange },
      withIncrement: true,
      withDecrement: true,
    });

    const input = screen.getByRole('textbox');
    const decrementButton = screen.getByLabelText('Decrease');

    expect(input).toHaveValue('5');

    await user.click(decrementButton);

    expect(input).toHaveValue('4');
    expect(onValueChange.mock.calls.length).toBe(1);

    await user.click(screen.getByText('external'));

    expect(input).toHaveValue((2.98765).toLocaleString());
  });

  it('should allow typing after default formatting on blur', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { onValueChange },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.23456,
      rootProps: { onValueChange },
    });

    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();
    input.blur();

    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();

    await user.clear(input);
    await user.keyboard('1.234567');
    expect(input).toHaveValue('1.234567');

    await fireEvent.blur(input);
    expect(input).toHaveValue((1.234567).toLocaleString());
  });

  it('should format to default canonical representation on blur', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { onValueChange },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.23456,
      rootProps: { onValueChange },
    });

    expect(input).toHaveValue((1.23456).toLocaleString());

    input.focus();

    await user.clear(input);
    await user.keyboard('1.23456000');
    expect(input).toHaveValue('1.23456000');

    await fireEvent.blur(input);
    expect(input).toHaveValue((1.23456).toLocaleString());
  });

  it('should handle multiple blur cycles with default formatting', async () => {
    const onValueChange = vi.fn();

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { onValueChange },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.23456789,
      rootProps: { onValueChange },
    });

    expect(input).toHaveValue((1.23456789).toLocaleString());

    input.focus();
    input.blur();

    expect(input).toHaveValue((1.23456789).toLocaleString());
    expect(onValueChange.mock.calls.length).toBe(0);

    input.focus();
    input.blur();

    expect(input).toHaveValue((1.23456789).toLocaleString());
    expect(onValueChange.mock.calls.length).toBe(0);
  });

  it('should handle edge case where parsed value equals current value but input differs', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { onValueChange },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.5,
      rootProps: { onValueChange },
    });

    expect(input).toHaveValue((1.5).toLocaleString());

    input.focus();

    await user.clear(input);
    await user.keyboard('1.50');
    expect(input).toHaveValue('1.50');

    await fireEvent.blur(input);
    expect((input as HTMLInputElement).value).toMatch(/^1[.,]5/);
  });

  it('should apply default formatting after external change during typing', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: null,
      externalButtonValue: 3.14159265,
      externalButtonLabel: 'set pi',
      rootProps: { onValueChange },
    });

    const input = screen.getByRole('textbox');

    input.focus();

    await user.keyboard('2.7');
    expect(input).toHaveValue('2.7');

    await user.click(screen.getByText('set pi'));

    expect(input).toHaveValue((3.14159265).toLocaleString());

    await fireEvent.blur(input);
    expect(input).toHaveValue((3.14159265).toLocaleString());
  });

  it('should round to explicit maximumFractionDigits on blur', async () => {
    const onValueChange = vi.fn();

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { onValueChange, format: { maximumFractionDigits: 2 } },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.23456,
      rootProps: { onValueChange, format: { maximumFractionDigits: 2 } },
    });

    expect(input).toHaveValue((1.23).toLocaleString());

    input.focus();
    input.blur();

    expect(input).toHaveValue((1.23).toLocaleString());
    expect(onValueChange.mock.calls.length).toBe(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe(1.23);
  });

  function renderControlledNumberField(
    format: NumberFormatOptionsWithRounding,
    locale: Intl.LocalesArgument = 'en-US',
    rootProps: { min?: number; max?: number; allowOutOfRange?: boolean } = {},
  ) {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: null,
      rootProps: {
        onValueChange,
        onValueCommitted,
        format: format as Intl.NumberFormatOptions,
        locale,
        ...rootProps,
      },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    return { input, onValueChange, onValueCommitted, user };
  }

  it.each([
    ['en-US', '1.239'],
    ['fr-FR', '1,239'],
    ['ar-EG', '١٫٢٣٩'],
  ] as const)(
    'should respect roundingMode when rounding to explicit maximumFractionDigits on blur in %s',
    async (locale: string, inputText: string) => {
      const format: NumberFormatOptionsWithRounding = {
        maximumFractionDigits: 2,
        roundingMode: 'floor',
      };

      const { input, onValueChange, user } = renderControlledNumberField(format, locale);

      await user.keyboard(inputText);
      await fireEvent.blur(input);

      expect(onValueChange.mock.lastCall?.[0]).toBe(1.23);
      expect(input).toHaveValue(
        new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions).format(1.239),
      );
    },
  );

  it('should not throw on blur when format uses roundingIncrement with fixed fraction digits', () => {
    const format: NumberFormatOptionsWithRounding = {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      roundingIncrement: 5,
    };

    render(NumberFieldTestHost, {
      rootProps: { defaultValue: 1.2, format: format as Intl.NumberFormatOptions },
    });

    const input = screen.getByRole('textbox');
    const expectedValue = new Intl.NumberFormat(
      undefined,
      format as Intl.NumberFormatOptions,
    ).format(1.2);

    expect(input).toHaveValue(expectedValue);

    input.focus();
    input.blur();

    expect(input).toHaveValue(expectedValue);
  });

  it('should commit roundingIncrement values on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      roundingIncrement: 5,
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(format);

    await user.keyboard('1.26');
    expect(onValueCommitted).not.toHaveBeenCalled();

    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(1.5);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.5);
    expect(input).toHaveValue(
      new Intl.NumberFormat('en-US', format as Intl.NumberFormatOptions).format(1.26),
    );
  });

  it('should commit significant digit rounded values on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      maximumSignificantDigits: 3,
      roundingMode: 'floor',
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(format);

    await user.keyboard('12345');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(12300);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(12300);
    expect(input).toHaveValue(
      new Intl.NumberFormat('en-US', format as Intl.NumberFormatOptions).format(12345),
    );
  });

  it('should preserve tiny percent significant digit rounded values on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'percent',
      maximumSignificantDigits: 2,
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(format);

    await user.keyboard('0.0001234%');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.0000012);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0000012);
    expect(input).toHaveValue(
      new Intl.NumberFormat('en-US', format as Intl.NumberFormatOptions).format(0.000001234),
    );
  });

  it('should commit roundingMode values on blur without explicit precision', async () => {
    const format: NumberFormatOptionsWithRounding = {
      minimumIntegerDigits: 1,
      roundingMode: 'floor',
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(format);

    await user.keyboard('1.2399');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(1.239);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.239);
    expect(input).toHaveValue(
      new Intl.NumberFormat('en-US', format as Intl.NumberFormatOptions).format(1.2399),
    );
  });

  it('should format controlled values with rounding options after external value changes', async () => {
    const format: NumberFormatOptionsWithRounding = {
      minimumIntegerDigits: 1,
      roundingMode: 'floor',
    };

    const { rerender } = render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: null,
      rootProps: { format: format as Intl.NumberFormatOptions },
    });
    const input = screen.getByRole('textbox');

    await rerender({
      valueMode: 'controlled-prop',
      controlledValue: 1.2399,
      rootProps: { format: format as Intl.NumberFormatOptions },
    });

    expect(input).toHaveValue(
      new Intl.NumberFormat(undefined, format as Intl.NumberFormatOptions).format(1.2399),
    );
  });

  it.each([
    [
      'percent',
      {
        style: 'percent',
        maximumFractionDigits: 2,
        roundingMode: 'floor',
      } as NumberFormatOptionsWithRounding,
      0.0123,
    ],
    [
      'percent with min-only precision',
      {
        style: 'percent',
        minimumFractionDigits: 2,
        roundingMode: 'floor',
      } as NumberFormatOptionsWithRounding,
      0.0123,
    ],
    [
      'unit percent',
      {
        style: 'unit',
        unit: 'percent',
        maximumFractionDigits: 2,
        roundingMode: 'floor',
      } as NumberFormatOptionsWithRounding,
      1.23,
    ],
  ] as const)(
    'should round %s values on blur',
    async (_label: string, format: NumberFormatOptionsWithRounding, expectedValue: number) => {
      const { input, onValueChange, user } = renderControlledNumberField(format);

      await user.keyboard('1.239%');
      await fireEvent.blur(input);

      expect(onValueChange.mock.lastCall?.[0]).toBe(expectedValue);
      expect(input).toHaveValue('1.23%');
    },
  );

  it('should parse locale prefix percent values on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'percent',
      maximumFractionDigits: 2,
    };
    const formatted = new Intl.NumberFormat('tr-TR', format).format(0.0123);

    const { input, onValueChange, onValueCommitted } = renderControlledNumberField(format, 'tr-TR');

    await fireEvent.input(input, { target: { value: formatted } });
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.0123);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0123);
    expect(input).toHaveValue(formatted);
  });

  it('should preserve exact percent precision boundaries with directional roundingMode on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'percent',
      maximumFractionDigits: 2,
      roundingMode: 'floor',
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(format);

    await user.keyboard('0.46%');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.0046);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0046);
    expect(input).toHaveValue('0.46%');
  });

  it('should preserve high-precision percent boundaries with directional roundingMode on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'percent',
      maximumFractionDigits: 16,
      roundingMode: 'floor',
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(format);

    await user.keyboard('0.46%');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.0046);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.0046);
    expect(input).toHaveValue('0.46%');
  });

  it('should commit the clamped value when blur rounding crosses a boundary', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'percent',
      maximumFractionDigits: 2,
    };

    const { input, onValueChange, onValueCommitted, user } = renderControlledNumberField(
      format,
      'en-US',
      { max: 0.01235 },
    );

    await user.keyboard('1.236%');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(0.01235);
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(0.01235);
  });

  it('should round currency values on blur without percent scaling', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
      roundingMode: 'floor',
    };

    const { input, onValueChange, user } = renderControlledNumberField(format);

    await user.keyboard('1.239');
    await fireEvent.blur(input);

    expect(onValueChange.mock.lastCall?.[0]).toBe(1.23);
    expect(input).toHaveValue(
      new Intl.NumberFormat('en-US', format as Intl.NumberFormatOptions).format(1.239),
    );
  });

  it('should not commit values that overflow while parsing on blur', async () => {
    const format: NumberFormatOptionsWithRounding = {
      style: 'percent',
      maximumFractionDigits: 2,
      roundingMode: 'floor',
    };
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();

    render(NumberFieldTestHost, {
      rootProps: {
        format: format as Intl.NumberFormatOptions,
        onValueChange,
        onValueCommitted,
      },
    });

    const input = screen.getByRole('textbox');
    const formattedOverflow = new Intl.NumberFormat(
      undefined,
      format as Intl.NumberFormatOptions,
    ).format(Number.MAX_VALUE);

    input.focus();
    await fireEvent.input(input, { target: { value: formattedOverflow } });
    await fireEvent.blur(input);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
    expect(input).toHaveValue(formattedOverflow);
  });

  it('should not commit a canceled blur change', async () => {
    const onValueChange = vi.fn(
      (_nextValue: number | null, details: NumberFieldRootChangeEventDetails) => {
        details.cancel();
      },
    );
    const onValueCommitted = vi.fn();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-prop',
      controlledValue: 0,
      rootProps: {
        format: { maximumFractionDigits: 2 },
        onValueChange,
        onValueCommitted,
      },
    });

    const input = screen.getByRole('textbox');

    input.focus();
    await fireEvent.input(input, { target: { value: '1.239' } });
    await fireEvent.blur(input);

    expect(onValueCommitted).not.toHaveBeenCalled();
    expect(input).toHaveValue('1.239');
  });

  it('should preserve default numeric precision while formatting display on blur', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: null,
      rootProps: { onValueChange, onValueCommitted },
    });
    const input = screen.getByRole('textbox');

    input.focus();

    await user.keyboard('1.23456');
    expect(input).toHaveValue('1.23456');
    expect(onValueChange.mock.lastCall?.[0]).toBe(1.23456);

    await fireEvent.blur(input);

    expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.23456);
    expect(input).toHaveValue((1.23456).toLocaleString());
  });

  it('should preserve values typed with more than 15 significant digits', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: null,
      rootProps: { onValueChange, onValueCommitted },
    });
    const input = screen.getByRole('textbox');

    input.focus();

    await user.keyboard('1.234567890123456');
    expect(input).toHaveValue('1.234567890123456');
    expect(onValueChange.mock.lastCall?.[0]).toBe(1.234567890123456);

    await fireEvent.blur(input);

    expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.234567890123456);
    expect(input).toHaveValue((1.234567890123456).toLocaleString());
  });

  it('keeps full numeric precision across no-edit focus/blur cycles and subsequent stepping', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const user = userEvent.setup();

    render(NumberFieldTestHost, {
      valueMode: 'controlled-self',
      initialValue: null,
      rootProps: { onValueChange, onValueCommitted },
      withIncrement: true,
    });
    const input = screen.getByRole('textbox');

    input.focus();
    await user.keyboard('1.23456');
    await fireEvent.blur(input);

    expect(input).toHaveValue((1.23456).toLocaleString());
    expect(onValueCommitted.mock.lastCall?.[0]).toBe(1.23456);

    input.focus();
    input.blur();
    expect(onValueCommitted.mock.calls.length).toBe(1);

    await user.click(screen.getByLabelText('Increase'));
    expect(onValueChange.mock.lastCall?.[0]).toBe(2.23456);
  });

  it('commits parsed value on blur and normalizes display for fr-FR', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      rootProps: { locale: 'fr-FR', onValueChange },
    });

    const input = screen.getByRole<HTMLInputElement>('textbox');
    input.focus();

    await fireEvent.input(input, { target: { value: '1234,5' } });
    expect(input).toHaveValue('1234,5');

    await fireEvent.blur(input);

    expect(onValueChange.mock.calls.length).toBe(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe(1234.5);

    expect(input.value).toBe((1234.5).toLocaleString('fr-FR'));
  });

  it('warns in development when clipboard text cannot be read during paste handling', () => {
    clearLoggedMessages();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 12 },
      });

      const input = screen.getByRole('textbox');
      input.focus();

      const pasteEvent = pasteWithError(input, new DOMException('Blocked', 'SecurityError'));

      expect(input).toHaveValue('12');
      expect(pasteEvent.defaultPrevented).toBe(false);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy.mock.calls[0]?.[0]).toContain(
        'Base UI: <NumberField.Input> could not read clipboard text during paste handling.',
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('reports an unchanged value once when a paste event carries no clipboard data', async () => {
    const onValueChange = vi.fn();

    render(NumberFieldTestHost, {
      rootProps: { defaultValue: 12, onValueChange },
    });

    const input = screen.getByRole('textbox');
    input.focus();

    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent, 'clipboardData', { value: null });
    await fireEvent(input, pasteEvent);

    expect(input).toHaveValue('12');
    expect(onValueChange.mock.calls.length).toBe(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe(12);
    expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
  });

  describe('single sign character', () => {
    function renderSigned() {
      render(NumberFieldTestHost, {
        rootProps: { min: -10, max: 10, defaultValue: -5 },
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');
      input.focus();
      expect(input).toHaveValue('-5');

      return {
        input,
        pressMinus() {
          return input.dispatchEvent(
            new window.KeyboardEvent('keydown', { key: '-', bubbles: true, cancelable: true }),
          );
        },
      };
    }

    it('blocks a second minus sign when the existing one is not selected', () => {
      const { input, pressMinus } = renderSigned();
      input.setSelectionRange(2, 2);
      expect(pressMinus()).toBe(false);
    });

    it('allows a minus sign that replaces the selected existing sign', () => {
      const { input, pressMinus } = renderSigned();
      input.setSelectionRange(0, 1);
      expect(pressMinus()).toBe(true);
    });

    it('allows a minus sign when the whole value is selected', () => {
      const { input, pressMinus } = renderSigned();
      input.setSelectionRange(0, input.value.length);
      expect(pressMinus()).toBe(true);
    });
  });

  describe('focus selection', () => {
    it('keeps the selection the browser set when focus moves into the input', () => {
      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 100 },
      });

      const input = screen.getByRole<HTMLInputElement>('textbox');

      input.setSelectionRange(0, input.value.length);
      input.focus();

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(input.value.length);
    });
  });

  describe('consumer-prevented defaults', () => {
    it('does not mark the field focused when the focus default is prevented', async () => {
      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { 'data-testid': 'field' },
        rootProps: { defaultValue: 1234 },
        inputProps: {
          onfocus: (event: FocusEvent) => event.preventDefault(),
        },
      });

      await fireEvent.focus(screen.getByRole('textbox'), { cancelable: true });

      expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
    });

    it('does not reformat, touch, or commit on blur when the blur default is prevented', async () => {
      const onValueCommitted = vi.fn();

      render(NumberFieldTestHost, {
        withField: true,
        fieldProps: { 'data-testid': 'field' },
        rootProps: { onValueCommitted },
        inputProps: {
          onblur: (event: FocusEvent) => event.preventDefault(),
        },
      });

      const input = screen.getByRole('textbox');
      await fireEvent.focus(input);
      await fireEvent.input(input, { target: { value: '5.10' } });
      await fireEvent.blur(input, { cancelable: true });

      expect(input).toHaveValue('5.10');
      expect(screen.getByTestId('field')).not.toHaveAttribute('data-touched');
      expect(onValueCommitted).not.toHaveBeenCalled();
    });

    it('ignores a change whose native default was already prevented', async () => {
      const onValueChange = vi.fn();

      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 5, onValueChange },
        inputProps: {
          oninput: (event: Event) => event.preventDefault(),
        },
      });

      const input = screen.getByRole('textbox');
      input.focus();
      await fireEvent.input(input, { target: { value: '9' }, cancelable: true });

      expect(input).toHaveValue('5');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not step when the keydown default is prevented', async () => {
      const onValueChange = vi.fn();

      render(NumberFieldTestHost, {
        rootProps: { defaultValue: 5, onValueChange },
        inputProps: {
          onkeydown: (event: KeyboardEvent) => event.preventDefault(),
        },
      });

      const input = screen.getByRole('textbox');
      input.focus();
      await fireEvent.keyDown(input, { key: 'ArrowUp' });

      expect(input).toHaveValue('5');
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
});
