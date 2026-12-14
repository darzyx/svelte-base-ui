import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { Autocomplete } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import ComboboxRegressionHost from '../combobox/__fixtures__/ComboboxRegressionHost.svelte';
import AutocompleteDeepHost from './__fixtures__/AutocompleteDeepHost.svelte';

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

  describe('deep behavioral parity', () => {
    it('preserves free-solo arbitrary text on Escape/blur, selects suggestion on click, and supports Empty + Clear', async () => {
      const onValueChange = vi.fn();
      render(AutocompleteDeepHost, { onValueChange });
      const input = screen.getByTestId('ac-input') as HTMLInputElement;

      // Typing free-solo non-matching value shows Empty and is NOT reverted on Escape/blur
      await fireEvent.input(input, { target: { value: 'Dragonfruit' } });
      expect(screen.getByTestId('ac-empty')).toBeTruthy();
      await fireEvent.keyDown(input, { key: 'Escape' });
      expect(screen.queryByTestId('ac-popup')).toBeNull();
      expect(input.value).toBe('Dragonfruit');

      // Clear empties input
      await fireEvent.click(screen.getByTestId('ac-clear'));
      expect(input.value).toBe('');

      // Typing matching prefix opens suggestions; clicking selects and closes
      await fireEvent.input(input, { target: { value: 'Apr' } });
      await fireEvent.click(screen.getByTestId('ac-item-Apricot'));
      expect(input.value).toBe('Apricot');
      expect(screen.queryByTestId('ac-popup')).toBeNull();
    });

    it('keeps all items unfiltered when mode="none" and sets aria-autocomplete accurately', async () => {
      const { unmount } = render(AutocompleteDeepHost, { mode: 'none' });
      const input = screen.getByTestId('ac-input') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-autocomplete', 'none');

      await fireEvent.input(input, { target: { value: 'zzz' } });
      expect(screen.getByTestId('ac-item-Apple')).toBeTruthy();
      expect(screen.getByTestId('ac-item-Cherry')).toBeTruthy();
      unmount();

      const ro = render(AutocompleteDeepHost, { mode: 'both', readOnly: true });
      expect(ro.getByTestId('ac-input')).toHaveAttribute('aria-autocomplete', 'none');
    });

    it('supports inline completion for mode="both" and mode="inline" without altering filterQuery or pointer hover', async () => {
      // mode="both": filters list by typed query AND previews highlighted item inline on keyboard navigation
      const rBoth = render(AutocompleteDeepHost, { mode: 'both' });
      const input = rBoth.getByTestId('ac-input') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-autocomplete', 'both');

      await fireEvent.input(input, { target: { value: 'Ap' } });
      expect(rBoth.getByTestId('ac-item-Apple')).toBeTruthy();
      expect(rBoth.getByTestId('ac-item-Apricot')).toBeTruthy();
      expect(rBoth.queryByTestId('ac-item-Banana')).toBeNull();

      // Pointer hover does NOT overwrite inline input value
      await fireEvent.mouseMove(rBoth.getByTestId('ac-item-Apple'));
      expect(input.value).toBe('Ap');

      // Keyboard navigation writes inline preview while preserving filter results ("Ap" matches both)
      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(input.value).toBe('Apricot');
      expect(rBoth.getByTestId('ac-item-Apple')).toBeTruthy();

      // Navigating past last item clears highlight and reverts inline preview back to typed query
      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(input.value).toBe('Ap');

      // Entering again from top previews Apple, then Escape reverts to typed query
      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(input.value).toBe('Apple');
      await fireEvent.keyDown(input, { key: 'Escape' });
      expect(input.value).toBe('Ap');
      rBoth.unmount();

      // mode="inline": keeps all items unfiltered AND previews on keyboard navigation
      const rInline = render(AutocompleteDeepHost, { mode: 'inline' });
      const inlineInput = rInline.getByTestId('ac-input') as HTMLInputElement;
      expect(inlineInput).toHaveAttribute('aria-autocomplete', 'inline');

      await fireEvent.input(inlineInput, { target: { value: 'Ch' } });
      expect(rInline.getByTestId('ac-item-Apple')).toBeTruthy();
      expect(rInline.getByTestId('ac-item-Cherry')).toBeTruthy();

      await fireEvent.keyDown(inlineInput, { key: 'ArrowDown' });
      expect(inlineInput.value).toBe('Apple');
      await fireEvent.keyDown(inlineInput, { key: 'Enter' });
      expect(inlineInput.value).toBe('Apple');
    });
  });
});
