import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Autocomplete } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ComboboxRegressionHost from '../combobox/__fixtures__/ComboboxRegressionHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Autocomplete />', () => {
  describeConformance(Autocomplete.Input, () => ({
    refInstanceof: HTMLInputElement,
    wrapper: Autocomplete.Root,
  }));

  it('sets required on visible input and defaults openOnInputClick to false', async () => {
    render(ComboboxRegressionHost, { mode: 'autocomplete' });

    const input = screen.getByTestId('ac-input') as HTMLInputElement;
    expect(input.required).toBe(true);

    // Clicking input does not open popup by default (openOnInputClick defaults to false)
    await fireEvent.click(input);
    expect(screen.queryByTestId('ac-popup')).toBeNull();

    // Typing opens filtered suggestions
    await fireEvent.input(input, { target: { value: 'Ban' } });
    expect(screen.getByTestId('ac-popup')).toBeTruthy();
    expect(screen.getByTestId('ac-opt-Banana')).toBeTruthy();
  });

  it('honors details.cancel() in onValueChange without mutating value or logging dev warnings', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const onValueChange = vi.fn((_next: unknown, details: { cancel: () => void }) => {
        details.cancel();
      });
      render(ComboboxRegressionHost, { mode: 'autocomplete-cancel', onValueChange });

      const input = screen.getByTestId('ac-input') as HTMLInputElement;
      expect(input.value).toBe('Apple');

      await fireEvent.input(input, { target: { value: 'Blocked' } });
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(input.value).toBe('Apple');
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
