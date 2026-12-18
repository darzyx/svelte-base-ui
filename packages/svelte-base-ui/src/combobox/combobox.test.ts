import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { Combobox } from './index.js';
import { describeConformance } from '../test/describeConformance.js';
import { describePopupConformance } from '../test/popupConformanceTests.js';
import { describePopupListConformance } from '../test/popupListConformanceTests.js';
import ComboboxRegressionHost from './__fixtures__/ComboboxRegressionHost.svelte';
import ComboboxDeepHost from './__fixtures__/ComboboxDeepHost.svelte';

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

  it('never leaks $state proxies into multiple onValueChange or strict isItemEqualToValue', async () => {
    const rawItems = [
      { value: 'ap', label: 'Apple' },
      { value: 'bn', label: 'Banana' },
    ];
    const onValueChange = vi.fn();
    render(ComboboxRegressionHost, {
      mode: 'multiple-objects',
      rawObjectItems: rawItems,
      onValueChange,
    });

    const input = screen.getByTestId('input');
    await fireEvent.click(input);

    // Strict reference equality (a, b) => a === b matches defaultValue item
    expect(screen.getByTestId('opt-ap').getAttribute('aria-selected')).toBe('true');

    await fireEvent.click(screen.getByTestId('opt-bn'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const emitted = onValueChange.mock.calls[0]![0] as typeof rawItems;
    expect(emitted[0]).toBe(rawItems[0]);
    expect(emitted[1]).toBe(rawItems[1]);
    expect(screen.getByTestId('opt-ap').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('opt-bn').getAttribute('aria-selected')).toBe('true');
  });

  it('closes popup with focusOut when blurring input to an outside element', async () => {
    const onOpenChange = vi.fn();
    render(ComboboxRegressionHost, { mode: 'single', externalValue: 'Apple', onOpenChange });

    const input = screen.getByTestId('input');
    const outside = screen.getByTestId('outside-btn');
    await fireEvent.click(input);
    expect(screen.getByTestId('popup')).toBeTruthy();

    await fireEvent.focusOut(input, { relatedTarget: outside });
    await waitFor(() => {
      expect(screen.queryByTestId('popup')).toBeNull();
    });
    const closeCall = onOpenChange.mock.calls.find(([open]) => open === false);
    expect(closeCall?.[1]?.reason).toBe('focus-out');
  });

  it('restores accepted value label when a locked value binding rejects selection', async () => {
    render(ComboboxRegressionHost, { mode: 'locked-value' });

    const input = screen.getByTestId('input') as HTMLInputElement;
    expect(input.value).toBe('Apple');

    await fireEvent.click(input);
    await fireEvent.click(screen.getByTestId('opt-Banana'));
    expect(input.value).toBe('Apple');
  });

  describePopupConformance({
    kind: 'combobox',
    triggerMouseAction: 'click',
    combobox: true,
    openReason: 'input-press',
    expectedAriaHasPopupValue: 'listbox',
  });

  describePopupListConformance({
    kind: 'combobox',
    itemRole: 'option',
    focusModel: 'virtual',
    homeEnd: false,
    typeahead: false,
    selectable: true,
    spaceActivates: false,
    enterSpaceOpen: false,
    triggerClickCloses: false,
    listEnd: 'escape',
  });

  describe('deep behavioral parity', () => {
    it('supports Chips/ChipRemove, Backspace chip removal, Clear, and FormData.getAll() in multiple mode', async () => {
      render(ComboboxDeepHost, {
        multiple: true,
        defaultValue: ['Apple', 'Banana'],
        inForm: true,
      });

      const input = screen.getByTestId('cb-input') as HTMLInputElement;
      const form = screen.getByTestId('cb-form') as HTMLFormElement;
      expect(screen.getByTestId('cb-chip-Apple')).toBeTruthy();
      expect(screen.getByTestId('cb-chip-Banana')).toBeTruthy();
      expect(new FormData(form).getAll('fruits')).toEqual(['Apple', 'Banana']);

      // Open popup, remove Banana via ChipRemove -> chip removed, popup stays open
      await fireEvent.click(input);
      expect(screen.getByTestId('cb-popup')).toBeTruthy();
      await fireEvent.click(screen.getByTestId('cb-chip-rm-Banana'));
      expect(screen.queryByTestId('cb-chip-Banana')).toBeNull();
      expect(screen.getByTestId('cb-chip-Apple')).toBeTruthy();
      expect(new FormData(form).getAll('fruits')).toEqual(['Apple']);

      // Backspace in empty input removes last chip (Apple)
      await fireEvent.keyDown(input, { key: 'Backspace' });
      expect(screen.queryByTestId('cb-chip-Apple')).toBeNull();
      expect(new FormData(form).getAll('fruits')).toEqual([]);
    });

    it('supports autoHighlight, limit, Combobox.Empty, Combobox.Clear, and Trigger toggle', async () => {
      render(ComboboxDeepHost, { autoHighlight: true, limit: 2 });
      const input = screen.getByTestId('cb-input') as HTMLInputElement;
      const trigger = screen.getByTestId('cb-trigger');

      // Trigger toggles open and closed cleanly
      await fireEvent.click(trigger);
      expect(screen.getByTestId('cb-popup')).toBeTruthy();
      // limit=2 caps rendered options
      expect(screen.getByTestId('cb-list').querySelectorAll('[role="option"]').length).toBe(2);

      await fireEvent.click(trigger);
      expect(screen.queryByTestId('cb-popup')).toBeNull();

      // Typing with autoHighlight highlights first match so Enter selects immediately
      await fireEvent.input(input, { target: { value: 'Blue' } });
      expect(screen.getByTestId('cb-opt-Blueberry')).toHaveAttribute('data-highlighted');
      await fireEvent.keyDown(input, { key: 'Enter' });
      expect(input.value).toBe('Blueberry');

      // Typing unmatched query renders Empty
      await fireEvent.input(input, { target: { value: 'zzzz' } });
      expect(screen.getByTestId('cb-empty')).toBeTruthy();

      // Clear resets input & value
      await fireEvent.click(screen.getByTestId('cb-clear'));
      expect(input.value).toBe('');
    });

    it('renders Combobox.Status live region and respects onValueChange cancel()', async () => {
      render(ComboboxDeepHost, {
        defaultValue: 'Apple',
        onValueChange: (_v: unknown, details: { cancel: () => void }) => details.cancel(),
      });
      const status = screen.getByTestId('cb-status');
      expect(status).toHaveAttribute('role', 'status');
      expect(status).toHaveAttribute('aria-live', 'polite');

      const input = screen.getByTestId('cb-input') as HTMLInputElement;
      await fireEvent.click(input);
      await fireEvent.click(screen.getByTestId('cb-opt-Cherry'));
      expect(input.value).toBe('Apple');
    });

    it('navigates chips with Arrow keys (LTR + RTL), focuses next chip on Delete/Backspace, and hands off Enter/ArrowDown/printable keys to input', async () => {
      const { unmount } = render(ComboboxDeepHost, {
        multiple: true,
        defaultValue: ['Apple', 'Banana', 'Cherry'],
      });

      const input = screen.getByTestId('cb-input');
      const apple = screen.getByTestId('cb-chip-Apple');
      const banana = screen.getByTestId('cb-chip-Banana');
      const cherry = screen.getByTestId('cb-chip-Cherry');

      // ArrowLeft / ArrowRight navigation in LTR
      banana.focus();
      await fireEvent.keyDown(banana, { key: 'ArrowLeft' });
      expect(apple).toHaveFocus();
      await fireEvent.keyDown(apple, { key: 'ArrowRight' });
      expect(banana).toHaveFocus();

      // Deleting middle chip (Banana) focuses NEXT chip (Cherry), matching upstream getIndexAfterChipRemoval
      await fireEvent.keyDown(banana, { key: 'Delete' });
      expect(screen.queryByTestId('cb-chip-Banana')).toBeNull();
      expect(cherry).toHaveFocus();

      // Deleting last chip (Cherry) focuses previous chip (Apple)
      await fireEvent.keyDown(cherry, { key: 'Backspace' });
      expect(screen.queryByTestId('cb-chip-Cherry')).toBeNull();
      expect(apple).toHaveFocus();

      // Enter & printable key return focus to input
      await fireEvent.keyDown(apple, { key: 'Enter' });
      expect(input).toHaveFocus();
      apple.focus();
      await fireEvent.keyDown(apple, { key: 'x' });
      expect(input).toHaveFocus();

      // ArrowDown on chip opens popup and focuses input
      apple.focus();
      await fireEvent.keyDown(apple, { key: 'ArrowDown' });
      expect(input).toHaveFocus();
      expect(screen.getByTestId('cb-popup')).toBeTruthy();

      // Deleting the final remaining chip focuses input
      apple.focus();
      await fireEvent.keyDown(apple, { key: 'Delete' });
      expect(screen.queryByTestId('cb-chip-Apple')).toBeNull();
      expect(input).toHaveFocus();
      unmount();

      // RTL reverses chip arrow keys
      const rtl = render(ComboboxDeepHost, {
        multiple: true,
        defaultValue: ['Apple', 'Banana'],
        direction: 'rtl',
      });
      const rApple = rtl.getByTestId('cb-chip-Apple');
      const rBanana = rtl.getByTestId('cb-chip-Banana');
      rApple.focus();
      await fireEvent.keyDown(rApple, { key: 'ArrowLeft' });
      expect(rBanana).toHaveFocus();
      await fireEvent.keyDown(rBanana, { key: 'ArrowRight' });
      expect(rApple).toHaveFocus();
      rtl.unmount();

      // Disabled and readOnly chips expose ARIA attributes & block keyboard removal
      const ro = render(ComboboxDeepHost, {
        multiple: true,
        defaultValue: ['Apple'],
        readOnly: true,
      });
      const roChip = ro.getByTestId('cb-chip-Apple');
      expect(roChip).toHaveAttribute('data-readonly');
      expect(roChip).not.toHaveAttribute('aria-readonly');
      roChip.focus();
      await fireEvent.keyDown(roChip, { key: 'Delete' });
      expect(ro.getByTestId('cb-chip-Apple')).toBeTruthy();
      ro.unmount();

      const dis = render(ComboboxDeepHost, {
        multiple: true,
        defaultValue: ['Apple'],
        disabled: true,
      });
      const disChip = dis.getByTestId('cb-chip-Apple');
      expect(disChip).toHaveAttribute('aria-disabled', 'true');
      expect(disChip).toHaveAttribute('data-disabled', '');
      disChip.focus();
      await fireEvent.keyDown(disChip, { key: 'Delete' });
      expect(dis.getByTestId('cb-chip-Apple')).toBeTruthy();
    });

    it('forwards browser autofill autoComplete string to hidden input (keeping aria-autocomplete="list") and honors loopFocus=false', async () => {
      const { container } = render(ComboboxDeepHost, {
        autoComplete: 'off',
        loopFocus: false,
        inForm: true,
      });

      const input = screen.getByTestId('cb-input') as HTMLInputElement;
      const hidden = container.querySelector('input[name="fruits"]') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(hidden).toHaveAttribute('autocomplete', 'off');

      await fireEvent.click(input);
      await fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(screen.getByTestId('cb-opt-Apple')).toHaveAttribute('data-highlighted');

      // loopFocus=false stops at first item on ArrowUp instead of escaping/wrapping
      await fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(screen.getByTestId('cb-opt-Apple')).toHaveAttribute('data-highlighted');
    });
  });
});
