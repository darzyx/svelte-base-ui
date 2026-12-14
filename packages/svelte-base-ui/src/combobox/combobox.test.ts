import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Combobox } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ComboboxRegressionHost from './__fixtures__/ComboboxRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Combobox />', () => {
  describeConformance(Combobox.Input, () => ({
    refInstanceof: HTMLInputElement,
    wrapper: Combobox.Root,
  }));

  it('does not put required on visible input for multiple Combobox so selected items submit with empty text', () => {
    render(ComboboxRegressionHost, { mode: 'multiple-required' });

    const form = screen.getByTestId('form') as HTMLFormElement;
    const input = screen.getByTestId('input') as HTMLInputElement;

    expect(input.required).toBe(false);
    expect(input.value).toBe('');
    expect(form.checkValidity()).toBe(true);
  });

  it('reverts typed text on close, clears value when input is emptied, and syncs external value changes', async () => {
    const { rerender } = render(ComboboxRegressionHost, {
      mode: 'single',
      externalValue: 'Apple',
    });

    const input = screen.getByTestId('input') as HTMLInputElement;
    expect(input.value).toBe('Apple');

    // Type unmatched text then close with Escape -> reverts to selected label
    await fireEvent.input(input, { target: { value: 'xyz' } });
    expect(input.value).toBe('xyz');
    await fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('Apple');

    // Emptying text clears selected value
    await fireEvent.input(input, { target: { value: '' } });
    expect(input.value).toBe('');

    // Controlled value change updates visible input text
    await rerender({ mode: 'single', externalValue: 'Cherry' });
    expect(input.value).toBe('Cherry');
  });

  it('restores DOM input value immediately when onInputValueChange is canceled', async () => {
    const onInputValueChange = vi.fn((_val: string, details: { cancel: () => void }) => {
      details.cancel();
    });
    render(ComboboxRegressionHost, {
      mode: 'single',
      externalValue: 'Apple',
      onInputValueChange,
    });

    const input = screen.getByTestId('input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'Blocked' } });

    expect(onInputValueChange).toHaveBeenCalled();
    expect(input.value).toBe('Apple');
  });

  it('serializes { value, label } object values as item.value in hidden input', () => {
    const { container } = render(ComboboxRegressionHost, { mode: 'object-value' });
    const hidden = container.querySelector('input[name="fruit"]') as HTMLInputElement;
    expect(hidden).not.toBeNull();
    expect(hidden.value).toBe('ap');
  });
});
