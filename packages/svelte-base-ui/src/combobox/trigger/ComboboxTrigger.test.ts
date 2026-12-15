import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { REASONS } from '../../internals/reasons.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import TriggerHost from './__fixtures__/TriggerHost.svelte';

describe('<Combobox.Trigger />', () => {
  describeConformance(Combobox.Trigger, () => ({
    refInstanceof: window.HTMLButtonElement,
    isButtonLike: true,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('sets tabIndex to -1 when not used as the main anchor', async () => {
    const user = userEvent.setup();
    render(TriggerHost, { withInputOutside: true });

    const input = screen.getByRole('combobox');
    const trigger = screen.getByTestId('trigger');

    expect(trigger).toHaveAttribute('tabindex', '-1');

    await user.click(input);
    expect(trigger).toHaveAttribute('tabindex', '-1');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('tabindex', '-1');
  });

  describe('prop: disabled', () => {
    it('should render disabled attribute when disabled', () => {
      render(TriggerHost, { triggerDisabled: true });
      expect(screen.getByTestId('trigger')).toHaveAttribute('disabled');
    });

    it('should inherit disabled state from ComboboxRoot', () => {
      render(TriggerHost, { disabled: true });
      expect(screen.getByTestId('trigger')).toHaveAttribute('disabled');
    });

    it('should inherit disabled state from Field.Root', () => {
      render(TriggerHost, { mode: 'field-disabled' });
      expect(screen.getByTestId('trigger')).toHaveAttribute('disabled');
    });

    it('should not open popup when disabled', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { triggerDisabled: true });

      await user.click(screen.getByTestId('trigger'));
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('ignores native keydown events on a disabled non-native trigger', () => {
      const onOpenChange = vi.fn();
      render(TriggerHost, { triggerDisabled: true, nonNative: true, onOpenChange });

      const trigger = screen.getByTestId('trigger');
      trigger.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
      );

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('should prioritize local disabled over root disabled', () => {
      render(TriggerHost, { disabled: false, triggerDisabled: true });
      expect(screen.getByTestId('trigger')).toHaveAttribute('disabled');
    });
  });

  it.each([
    { name: 'single selection', mode: 'field-validate-combobox', expectedValue: 'apple' },
    { name: 'no selection', mode: 'field-validate-autocomplete', expectedValue: 'query' },
  ])('validates the $name value when blurred', ({ mode, expectedValue }) => {
    const validate = vi.fn();
    render(TriggerHost, { mode, validate });

    const trigger = screen.getByTestId('trigger');
    fireEvent.focus(trigger);
    fireEvent.blur(trigger);

    expect(validate).toHaveBeenCalledWith(expectedValue, expect.anything());
  });

  it('ignores a pending mouseup after the trigger unmounts', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(TriggerHost, {
      mode: 'unmount-trigger',
      showTrigger: true,
      onOpenChange,
    });

    fireEvent.mouseDown(screen.getByTestId('trigger'), { button: 0 });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
    onOpenChange.mockClear();

    await rerender({ mode: 'unmount-trigger', showTrigger: false, onOpenChange });

    fireEvent.mouseUp(document.body, { clientX: 100, clientY: 100 });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('does not select when closed typeahead matches an item without a value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(TriggerHost, { mode: 'sparse-undefined', onValueChange });

    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await user.keyboard('a');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  describe('prop: readOnly', () => {
    it('applies the data-readonly style hook only when readOnly', async () => {
      const { rerender } = render(TriggerHost, { readOnly: true });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('data-readonly', '');

      await rerender({ readOnly: false });
      expect(trigger).not.toHaveAttribute('data-readonly');
    });

    it('opens the popup when readOnly', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { readOnly: true });

      await user.click(screen.getByTestId('trigger'));
      expect(await screen.findByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
    });

    it.each([
      { name: 'ArrowDown', key: '{ArrowDown}' },
      { name: 'ArrowUp', key: '{ArrowUp}' },
      { name: 'Enter', key: '{Enter}' },
      { name: 'Space', key: '[Space]' },
    ])('opens on $name when readOnly', async ({ key }) => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(TriggerHost, { readOnly: true, withInputInside: true, onOpenChange });

      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      await user.keyboard(key);

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole('listbox')).not.toBe(null);
    });

    it('does not commit a value with typeahead on a closed trigger', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(TriggerHost, {
        readOnly: true,
        withValue: true,
        items: ['apple', 'banana'],
        onValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      trigger.focus();
      await user.keyboard('b');

      expect(onValueChange).not.toHaveBeenCalled();
      expect(trigger).toHaveAttribute('data-placeholder');
    });

    it('opens when readOnly=false (control)', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { readOnly: false });

      await user.click(screen.getByTestId('trigger'));
      expect(await screen.findByRole('listbox')).not.toBe(null);
    });
  });

  describe('interaction behavior', () => {
    it('should toggle popup when enabled', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { withInputOutside: true });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      await user.click(trigger);
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('should call onOpenChange when toggling', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();
      render(TriggerHost, { onOpenChange: handleOpenChange });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => expect(handleOpenChange).toHaveBeenCalledTimes(1));
      expect(handleOpenChange.mock.calls[0]![0]).toBe(true);
    });

    it('opens popup when pressing ArrowDown or ArrowUp', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { withInputOutside: true });

      const trigger = screen.getByTestId('trigger');
      trigger.focus();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('listbox')).not.toBe(null);
      expect(screen.getByRole('combobox')).toHaveFocus();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).toBe(null);

      trigger.focus();
      await user.keyboard('{ArrowUp}');
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(screen.getByRole('combobox')).toHaveFocus();
    });

    it('does not open on ArrowDown/ArrowUp when reference is a textarea', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { mode: 'textarea' });

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);
      await user.keyboard('{ArrowDown}');
      expect(screen.queryByRole('listbox')).toBe(null);
      await user.keyboard('{ArrowUp}');
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('fires with reason trigger-press when Trigger is clicked', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(TriggerHost, { onOpenChange });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => expect(onOpenChange).toHaveBeenCalledTimes(1));
      expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
      expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
    });
  });

  describe('drag selection', () => {
    it('commits selection when the input is outside the popup', async () => {
      const handleValueChange = vi.fn();
      render(TriggerHost, { withInputOutside: true, onValueChange: handleValueChange });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });

      await screen.findByRole('listbox');
      const option = await screen.findByRole('option', { name: 'Beta' });

      fireEvent.mouseMove(option);
      await waitFor(() => expect(option).toHaveAttribute('data-highlighted'));

      fireEvent.mouseUp(option, { button: 0 });

      await waitFor(() => expect(handleValueChange).toHaveBeenCalledTimes(1));
      expect(handleValueChange.mock.calls[0]![0]).toBe('beta');
    });

    it('commits selection when the input is inside the popup and the pointer is released over an item', async () => {
      const handleValueChange = vi.fn();
      render(TriggerHost, { withInputInside: true, onValueChange: handleValueChange });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });

      await screen.findByRole('listbox');
      const option = await screen.findByRole('option', { name: 'Beta' });

      fireEvent.mouseMove(option);
      await waitFor(() => expect(option).toHaveAttribute('data-highlighted'));

      fireEvent.mouseUp(option, { button: 0 });

      await waitFor(() => expect(handleValueChange).toHaveBeenCalledTimes(1));
      expect(handleValueChange.mock.calls[0]![0]).toBe('beta');
    });

    it('does not commit selection if the pointer never hovers the item', async () => {
      const handleValueChange = vi.fn();
      render(TriggerHost, { withInputInside: true, onValueChange: handleValueChange });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });

      await screen.findByRole('listbox');
      const option = await screen.findByRole('option', { name: 'Beta' });

      fireEvent.mouseUp(option, { button: 0 });

      expect(handleValueChange).not.toHaveBeenCalled();
    });
  });

  describe('cancel-open', () => {
    it('closes the popup when mouseup occurs outside the trigger bounds', async () => {
      const onOpenChange = vi.fn();
      render(TriggerHost, { onOpenChange });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });

      await screen.findByRole('listbox');

      fireEvent.mouseUp(document.body, { button: 0, clientX: 999, clientY: 999 });

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.cancelOpen);
    });

    it('keeps the popup open when mouseup remains near the trigger bounds', async () => {
      render(TriggerHost);

      const trigger = screen.getByTestId('trigger');
      trigger.getBoundingClientRect = () =>
        ({
          left: 0,
          top: 0,
          right: 100,
          bottom: 40,
          width: 100,
          height: 40,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect;

      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });

      const listbox = await screen.findByRole('listbox');
      fireEvent.mouseUp(document.body, { button: 0, clientX: 1, clientY: 1 });

      expect(listbox.isConnected).toBe(true);
    });

    it('closes the popup when the release is more than 5px outside the trigger bounds', async () => {
      render(TriggerHost);

      const trigger = screen.getByTestId('trigger');
      trigger.getBoundingClientRect = () =>
        ({
          left: 100,
          top: 100,
          right: 200,
          bottom: 140,
          width: 100,
          height: 40,
          x: 100,
          y: 100,
          toJSON: () => ({}),
        }) as DOMRect;

      fireEvent.pointerDown(trigger, { pointerType: 'mouse', button: 0 });
      fireEvent.mouseDown(trigger, { button: 0 });

      await screen.findByRole('listbox');

      fireEvent.mouseUp(document.body, { button: 0, clientX: 94, clientY: 120 });

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });
  });

  describe('aria attributes', () => {
    it('sets aria-required attribute when required (input inside popup)', () => {
      render(TriggerHost, { required: true });
      expect(screen.getByTestId('trigger')).toHaveAttribute('aria-required', 'true');
    });

    it('does not set aria-required attribute when the input is outside the popup', () => {
      render(TriggerHost, { required: true, withInputOutside: true });
      expect(screen.getByTestId('trigger')).not.toHaveAttribute('aria-required');
    });

    it('sets aria-readonly attribute when readOnly (input inside popup)', () => {
      render(TriggerHost, { readOnly: true });
      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveAttribute('role', 'combobox');
      expect(trigger).toHaveAttribute('aria-readonly', 'true');
    });

    it('does not set aria-readonly attribute when the input is outside the popup', () => {
      render(TriggerHost, { readOnly: true, withInputOutside: true });
      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveAttribute('role');
      expect(trigger).not.toHaveAttribute('aria-readonly');
      expect(screen.getByTestId('input')).toHaveAttribute('aria-readonly', 'true');
    });

    it('sets all aria attributes on the trigger when closed', () => {
      render(TriggerHost);
      const trigger = screen.getByTestId('trigger');

      expect(trigger).toHaveAttribute('tabindex', '0');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      expect(trigger).not.toHaveAttribute('aria-controls');
    });

    it('sets all aria attributes on the trigger when open', async () => {
      const user = userEvent.setup();
      render(TriggerHost);

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      await screen.findByRole('listbox');
      const popup = screen.getByRole('dialog');

      expect(trigger).toHaveAttribute('tabindex', '0');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      expect(popup.id).not.toBe('');
      expect(trigger).toHaveAttribute('aria-controls', popup.id);
    });
  });

  describe('typeahead', () => {
    it('selects item when typing on focused trigger (input inside popup)', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { items: ['apple', 'banana', 'cherry'], withValue: true });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).not.toHaveTextContent('apple');

      trigger.focus();
      await user.keyboard('a');

      expect(trigger).toHaveTextContent('apple');
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('selects item when typing after the popup has been opened and closed (items prop)', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { items: ['apple', 'banana', 'cherry'], withValue: true });

      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      await screen.findByRole('listbox');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      await waitFor(() => expect(trigger).toHaveFocus());

      await user.keyboard('b');
      await waitFor(() => expect(trigger).toHaveTextContent('banana'));
    });

    it.each([false, true])(
      'cycles to the next matching item when typing after open/close (no items prop, keepMounted %s)',
      async (keepMounted) => {
        const user = userEvent.setup();
        render(TriggerHost, {
          defaultValue: 'apple',
          keepMounted,
          withValue: true,
          mode: 'reorder-closed',
        });

        const trigger = screen.getByTestId('trigger');

        await user.click(trigger);
        await screen.findByRole('listbox');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
        await waitFor(() => expect(trigger).toHaveFocus());

        await user.keyboard('a');
        await waitFor(() => expect(trigger).toHaveTextContent('apricot'));
      },
    );

    it('cycles from the selected item after reordering items while closed (no items prop)', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { mode: 'reorder-closed' });

      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      await screen.findByRole('listbox');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      await waitFor(() => expect(trigger).toHaveFocus());

      fireEvent.click(screen.getByTestId('reorder'));
      await Promise.resolve();

      await user.keyboard('a');
      await waitFor(() => expect(trigger).toHaveTextContent('apricot'));
    });

    it('only matches mounted indexed item labels when typing on the focused trigger', async () => {
      const user = userEvent.setup();
      render(TriggerHost, { mode: 'remove-indexed' });

      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      await screen.findByRole('listbox');

      await user.click(screen.getByRole('button', { name: 'Remove banana' }));
      await waitFor(() => expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null));
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      trigger.focus();
      await user.keyboard('b');

      await waitFor(() => expect(trigger).toHaveTextContent('blueberry'));
    });
  });

  describe('data state attributes', () => {
    it('toggles data-list-empty when the filtered list is empty', async () => {
      const user = userEvent.setup();
      render(TriggerHost, {
        items: ['apple', 'banana'],
        withInputOutside: true,
      });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      expect(trigger).not.toHaveAttribute('data-list-empty');

      await user.type(input, 'zzz');
      expect(trigger).toHaveAttribute('data-list-empty');

      await user.clear(input);
      expect(trigger).not.toHaveAttribute('data-list-empty');
    });

    it('has data-placeholder when no value is selected', () => {
      render(TriggerHost, { withValue: true, placeholder: 'Select' });
      expect(screen.getByTestId('trigger')).toHaveAttribute('data-placeholder');
    });

    it('does not have data-placeholder when value is selected', () => {
      render(TriggerHost, { defaultValue: 'alpha', withValue: true, placeholder: 'Select' });
      expect(screen.getByTestId('trigger')).not.toHaveAttribute('data-placeholder');
    });

    it('has data-placeholder when multiple mode has empty array', () => {
      render(TriggerHost, {
        multiple: true,
        defaultValue: [],
        withValue: true,
        placeholder: 'Select',
      });
      expect(screen.getByTestId('trigger')).toHaveAttribute('data-placeholder');
    });

    it('does not have data-placeholder when multiple mode has a default value', () => {
      render(TriggerHost, {
        multiple: true,
        defaultValue: ['alpha'],
        withValue: true,
        placeholder: 'Select',
      });
      expect(screen.getByTestId('trigger')).not.toHaveAttribute('data-placeholder');
    });
  });
});
