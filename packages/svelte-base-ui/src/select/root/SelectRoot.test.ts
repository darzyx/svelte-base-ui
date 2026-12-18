import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import userEvent from '@testing-library/user-event';
import { SelectSeparatorDataAttributes } from '../index.js';
import type { SelectRootChangeEventDetails } from '../types.js';
import { REASONS } from '../../internals/reasons.js';
import SelectRootCoreHost from '../__fixtures__/SelectRootCoreHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

beforeEach(() => {
  (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('<Select.Root />', () => {
  it('exposes the orientation attribute rendered by Separator', () => {
    render(SelectRootCoreHost, { mode: 'separator' });

    const separator = screen.getByRole('presentation');
    expect(separator).toHaveAttribute(SelectSeparatorDataAttributes.orientation, 'vertical');
  });

  describe('manual unmount lifecycle', () => {
    it('automatically unmounts with an actions ref and completes closing once', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      expect(onOpenChangeComplete).not.toHaveBeenCalled();
      await user.click(screen.getByRole('combobox'));
      await screen.findByRole('listbox');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      flushSync(() => actions.unmount());
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('keeps the popup mounted until the unmount action completes closing', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      const { rerender } = render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onOpenChange: (open: boolean, details: SelectRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      flushSync(() => actions.unmount());
      await flushMicrotasks();
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      await rerender({ open: true });
      await screen.findByRole('listbox');
      await rerender({ open: false });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
    });

    it('clears the opt-out when a controlled reopen interrupts a pending unmount', async () => {
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      const { rerender } = render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onOpenChange: (open: boolean, details: SelectRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      await rerender({ open: true });
      await rerender({ open: false });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('ignores an opt-out on a canceled close', async () => {
      let cancel = true;
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChange: (open: boolean, details: SelectRootChangeEventDetails) => {
          if (!open && cancel) {
            details.preventUnmountOnClose();
            details.cancel();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.queryByRole('listbox')).not.toBe(null);
      cancel = false;
      await user.click(screen.getByRole('option'));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('keeps the opt-out when a controlled close is applied asynchronously', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        deferredOpenClose: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onOpenChange: (nextOpen: boolean, details: SelectRootChangeEventDetails) => {
          if (!nextOpen) {
            details.preventUnmountOnClose();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      await waitFor(() =>
        expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false'),
      );
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

      flushSync(() => actions.unmount());
      await flushMicrotasks();
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('closes through the `close` action so `onOpenChange` can opt out', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const reasons: string[] = [];
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onOpenChange: (open: boolean, details: SelectRootChangeEventDetails) => {
          reasons.push(details.reason);
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
      });

      flushSync(() => actions.close());
      expect(reasons).toEqual([REASONS.imperativeAction]);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).not.toBe(null);

      flushSync(() => actions.unmount());
      await flushMicrotasks();
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('ignores `unmount` while the popup is open', () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });
      const popup = screen.getByRole('listbox');

      flushSync(() => actions.unmount());

      expect(screen.getByRole('listbox')).toBe(popup);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    });

    it('unmounts when `close` and `unmount` are called in one batch', () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onOpenChange: (open: boolean, details: SelectRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
      });

      flushSync(() => {
        actions.close();
        actions.unmount();
      });

      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('still unmounts on a later close after `unmount` was called while open', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      flushSync(() => actions.unmount());
      expect(screen.queryByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
    });

    it('still unmounts on a later close after `unmount` and a reopen in one batch', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      let optOut = true;
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        reopenOnComplete: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onOpenChange: (nextOpen: boolean, details: SelectRootChangeEventDetails) => {
          if (!nextOpen && optOut) {
            details.preventUnmountOnClose();
          }
        },
      });

      flushSync(() => actions.close());
      expect(screen.queryByRole('listbox')).not.toBe(null);

      flushSync(() => actions.unmount());
      expect(screen.queryByRole('listbox')).not.toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

      optOut = false;
      await user.click(screen.getByRole('option'));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
    });

    it('does not call `onOpenChange` when the `close` action is called while closed', () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChange = vi.fn();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        onOpenChange,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      flushSync(() => actions.close());
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    });

    it('completes closing once when `unmount` is called twice in one batch', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const onOpenChangeComplete = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'manual-unmount',
        defaultOpen: true,
        onOpenChangeComplete,
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onOpenChange: (open: boolean, details: SelectRootChangeEventDetails) => {
          if (!open) {
            details.preventUnmountOnClose();
          }
        },
      });

      await user.click(screen.getByRole('option'));
      expect(screen.queryByRole('listbox')).not.toBe(null);

      flushSync(() => {
        actions.unmount();
        actions.unmount();
      });
      expect(screen.queryByRole('listbox')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });
  });

  describe('prop: defaultValue', () => {
    it('should select the item by default', async () => {
      render(SelectRootCoreHost, { mode: 'default-value' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.click(trigger);
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'b', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });
  });

  describe('prop: value', () => {
    it('should select the item specified by the value prop', async () => {
      render(SelectRootCoreHost, { mode: 'value', value: 'b' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.click(trigger);
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'b', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });

    it('selects the controlled value when the popup is mounted on the initial render', () => {
      render(SelectRootCoreHost, { mode: 'value-initial-open' });

      expect(screen.getByRole('option', { name: 'b', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
      expect(screen.getByRole('option', { name: 'a', hidden: false })).not.toHaveAttribute(
        'data-selected',
      );
    });

    it('should update the selected item when the value prop changes', async () => {
      const { rerender } = render(SelectRootCoreHost, { mode: 'value', value: 'a' });

      const trigger = screen.getByTestId('trigger');
      fireEvent.click(trigger);
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'a', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );

      await rerender({ value: 'b' });

      expect(screen.getByRole('option', { name: 'b', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
      expect(screen.getByRole('option', { name: 'a', hidden: false })).not.toHaveAttribute(
        'data-selected',
      );
    });

    it('should not update the internal value if the controlled value prop does not change', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'value',
        value: 'a',
        lockedValue: true,
        onValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveTextContent('a');

      await user.click(trigger);
      await user.click(await screen.findByRole('option', { name: 'b' }));

      expect(onValueChange).toHaveBeenCalledOnce();
      expect(onValueChange.mock.calls[0]![0]).toBe('b');
      expect(trigger).toHaveTextContent('a');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(trigger);

      expect(await screen.findByRole('option', { name: 'a' })).toHaveAttribute('data-selected');
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-selected');
    });

    it('updates <Select.Value /> label when the value prop changes before the popup opens', async () => {
      const { rerender } = render(SelectRootCoreHost, { mode: 'value', value: 'b' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveTextContent('b');

      await rerender({ value: 'a' });
      await flushMicrotasks();

      expect(trigger).toHaveTextContent('a');
    });
  });

  describe('prop: itemToStringValue', () => {
    it('uses itemToStringValue for form submission', () => {
      render(SelectRootCoreHost, { mode: 'item-to-string-value' });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).toHaveValue('US');
    });

    it('uses itemToStringValue for multiple selection form submission', () => {
      const { container } = render(SelectRootCoreHost, {
        mode: 'item-to-string-value-multiple',
      });

      const hiddenInputs = container.querySelectorAll('input[name="countries"]');
      expect(hiddenInputs).toHaveLength(2);
      expect(hiddenInputs[0]).toHaveValue('US');
      expect(hiddenInputs[1]).toHaveValue('CA');
    });

    it('does not invoke itemToStringValue with the value array in multiple mode', () => {
      const { container } = render(SelectRootCoreHost, {
        mode: 'item-to-string-value-multiple-strict',
      });

      const hiddenInputs = container.querySelectorAll('input[name="countries"]');
      expect(hiddenInputs).toHaveLength(2);
      expect(hiddenInputs[0]).toHaveValue('US');
      expect(hiddenInputs[1]).toHaveValue('CA');
    });
  });

  describe('prop: itemToStringLabel', () => {
    it('uses itemToStringLabel for trigger text when value is object', () => {
      render(SelectRootCoreHost, { mode: 'item-to-string-label' });

      expect(screen.getByTestId('trigger')).toHaveTextContent('Canada');
    });

    it('updates trigger text with itemToStringLabel after selecting object item', async () => {
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'item-to-string-label-open' });

      await user.click(screen.getByRole('option', { name: 'Canada' }));
      expect(screen.getByTestId('trigger')).toHaveTextContent('Canada');
    });
  });

  describe('prop: onValueChange', () => {
    it('should call onValueChange when an item is selected', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const handleValueChange = vi.fn();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootCoreHost, {
        mode: 'on-value-change-controlled',
        onValueChange: handleValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await vi.advanceTimersByTimeAsync(200);

      const option = await screen.findByRole('option', { name: 'b' });
      await user.click(option);

      expect(handleValueChange.mock.calls[0]![0]).toBe('b');
    });

    it('is not called twice on select', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const handleValueChange = vi.fn();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootCoreHost, {
        mode: 'on-value-change-uncontrolled',
        onValueChange: handleValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await vi.advanceTimersByTimeAsync(200);

      const option = await screen.findByRole('option', { name: 'b' });
      await user.click(option);

      expect(handleValueChange.mock.calls.length).toBe(1);
    });
  });

  describe('prop: defaultOpen', () => {
    it('should open the select by default', () => {
      render(SelectRootCoreHost, { mode: 'default-open' });

      const listbox = screen.getByRole('listbox', { hidden: false });
      expect(listbox).toBeVisible();
      expect(listbox).not.toHaveAttribute('aria-orientation');
    });

    it('should select an item and close when clicked while opened by default', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'default-open',
        onValueChange: handleValueChange,
      });

      expect(screen.queryByRole('listbox')).toBeVisible();

      const optionB = screen.getByRole('option', { name: 'b' });
      fireEvent.mouseMove(optionB);
      await user.click(optionB);
      await flushMicrotasks();

      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]![0]).toBe('b');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
    });
  });

  it('does not dismiss when pressing portalled content inside the popup but outside the list', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'portalled-inside-popup' });

    await user.click(screen.getByText('Portalled content'));

    expect(screen.getByRole('listbox')).not.toBe(null);
  });

  it('should handle browser autofill', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'autofill-basic' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });
    expect(selectInput).toHaveAttribute('name', 'select');
    fireEvent.change(selectInput, { target: { value: 'b' } });
    await flushMicrotasks();

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');
    });
  });

  it('ignores browser autofill in multiple mode', async () => {
    const handleValueChange = vi.fn();
    render(SelectRootCoreHost, {
      mode: 'autofill-multiple',
      onValueChange: handleValueChange,
    });

    const selectInput = screen.getByRole('textbox', { hidden: true });
    fireEvent.change(selectInput, { target: { value: 'b' } });
    await flushMicrotasks();

    expect(handleValueChange).not.toHaveBeenCalled();
  });

  it('leaves the value untouched when autofill matches no item', async () => {
    const handleValueChange = vi.fn();
    render(SelectRootCoreHost, {
      mode: 'autofill-no-match',
      onValueChange: handleValueChange,
    });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    fireEvent.change(selectInput, { target: { value: 'not-an-option' } });
    await flushMicrotasks();

    expect(handleValueChange).not.toHaveBeenCalled();
    expect(trigger).toHaveTextContent('a');
  });

  it('redirects focus to the trigger when the hidden input is focused', async () => {
    render(SelectRootCoreHost, { mode: 'autofill-focus-redirect' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    selectInput.focus();

    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('should pass autoComplete to the hidden input', () => {
    render(SelectRootCoreHost, { mode: 'autofill-autocomplete' });

    const hiddenInput = screen.getByRole('textbox', { hidden: true });
    expect(hiddenInput).toHaveAttribute('name', 'country');
    expect(hiddenInput).toHaveAttribute('autocomplete', 'country');
  });

  it('should handle browser autofill with object values', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'autofill-object' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });
    expect(selectInput).toHaveAttribute('name', 'country');
    fireEvent.change(selectInput, { target: { value: 'CA' } });
    await flushMicrotasks();

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Canada', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });
  });

  it('should handle browser autofill with object values when autofill uses the label', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'autofill-object' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });
    expect(selectInput).toHaveAttribute('name', 'country');

    fireEvent.change(selectInput, { target: { value: 'Canada' } });
    await flushMicrotasks();

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Canada', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });
  });

  it('matches browser autofill against an item rendered label for primitive values regardless of case', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'autofill-primitive-case' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    fireEvent.change(selectInput, { target: { value: 'canada' } });
    await flushMicrotasks();

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Canada', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });
  });

  it('matches browser autofill by serialized value before an earlier rendered label', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'autofill-value-before-label' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    fireEvent.change(selectInput, { target: { value: 'US' } });
    await flushMicrotasks();

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'United States', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });
    expect(screen.getByRole('option', { name: 'US', hidden: false })).not.toHaveAttribute(
      'data-selected',
    );
  });

  it('matches browser autofill when an earlier item has no rendered label', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'autofill-null-label-earlier' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    fireEvent.change(selectInput, { target: { value: 'Canada' } });
    await flushMicrotasks();

    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Canada', hidden: false })).toHaveAttribute(
        'data-selected',
        '',
      );
    });
  });

  it('marks the field dirty and validates after successful autofill', async () => {
    const validateSpy = vi.fn((value: unknown) => (value === 'CA' ? null : 'error'));
    render(SelectRootCoreHost, { mode: 'autofill-field-dirty', validate: validateSpy });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    expect(trigger).not.toHaveAttribute('data-dirty');

    fireEvent.change(selectInput, { target: { value: 'CA' } });
    await flushMicrotasks();

    await waitFor(() => {
      expect(validateSpy).toHaveBeenCalled();
    });

    expect(validateSpy.mock.calls[validateSpy.mock.calls.length - 1]![0]).toBe('CA');
    expect(trigger).toHaveAttribute('data-dirty', '');
  });

  it('does not update field state when autofill is canceled', async () => {
    render(SelectRootCoreHost, { mode: 'autofill-canceled' });

    const trigger = screen.getByTestId('trigger');
    const selectInput = screen.getByRole('textbox', { hidden: true });

    expect(trigger).not.toHaveAttribute('data-dirty');
    expect(screen.getByTestId('error')).toHaveTextContent('server error');

    fireEvent.change(selectInput, { target: { value: 'CA' } });
    await flushMicrotasks();

    expect(trigger).not.toHaveAttribute('data-dirty');
    expect(screen.getByTestId('error')).toHaveTextContent('server error');
  });

  it('removes [data-dirty] in multiple mode after returning to the initial value', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'dirty-multiple-return' });

    const trigger = screen.getByTestId('trigger');
    const optionB = await screen.findByRole('option', { name: 'b' });

    expect(trigger).not.toHaveAttribute('data-dirty');

    await user.click(optionB);
    await waitFor(() => {
      expect(trigger).toHaveAttribute('data-dirty', '');
    });

    await user.click(optionB);
    await waitFor(() => {
      expect(trigger).not.toHaveAttribute('data-dirty');
    });
  });

  it('compares object values with isItemEqualToValue when clearing [data-dirty] in multiple mode', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'dirty-multiple-object-equality' });

    const trigger = screen.getByTestId('trigger');
    const optionA = await screen.findByRole('option', { name: 'a' });

    expect(trigger).not.toHaveAttribute('data-dirty');

    await user.click(optionA);
    await waitFor(() => {
      expect(trigger).toHaveAttribute('data-dirty', '');
    });

    await user.click(optionA);
    await waitFor(() => {
      expect(trigger).not.toHaveAttribute('data-dirty');
    });
  });

  it('does not invoke isItemEqualToValue with the value array in multiple mode when empty', async () => {
    const isItemEqualToValue = vi.fn((a: { value: string }, b: { value: string }) => {
      if (Array.isArray(b)) {
        throw new Error('isItemEqualToValue received the value array');
      }
      return a.value === b.value;
    });

    render(SelectRootCoreHost, { mode: 'empty-multiple-equality', isItemEqualToValue });

    expect(screen.getByTestId('trigger')).not.toBeNull();
    expect(await screen.findAllByRole('option')).toHaveLength(2);
    expect(isItemEqualToValue).not.toHaveBeenCalledWith(expect.anything(), expect.any(Array));
  });

  it('keeps [data-dirty] in multiple mode when the same values return in a different order', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'dirty-multiple-order' });

    const trigger = screen.getByTestId('trigger');
    const optionA = await screen.findByRole('option', { name: 'a' });

    expect(trigger).not.toHaveAttribute('data-dirty');

    await user.click(optionA);
    await user.click(optionA);

    await waitFor(() => {
      expect(trigger).toHaveAttribute('data-dirty', '');
    });
  });

  it.each([
    { lockState: 'readOnly', label: 'inside Field', withField: true },
    { lockState: 'disabled', label: 'inside Field', withField: true },
    { lockState: 'readOnly', label: 'outside Field', withField: false },
    { lockState: 'disabled', label: 'outside Field', withField: false },
  ] as const)(
    'ignores hidden-input autofill when $lockState $label',
    async ({ lockState, withField }) => {
      const onValueChange = vi.fn();
      render(SelectRootCoreHost, {
        mode: 'autofill-locked',
        lockState,
        withField,
        onValueChange,
      });

      const selectInput = screen.getByRole<HTMLInputElement>('textbox', { hidden: true });
      expect(selectInput).toHaveAttribute('name', 'select');

      const expectedError = withField ? 'test' : undefined;
      expect(screen.queryByTestId('error')?.textContent).toBe(expectedError);

      fireEvent.change(selectInput, { target: { value: 'b' } });
      await flushMicrotasks();

      expect(onValueChange).not.toHaveBeenCalled();
      expect(selectInput.value).toBe('');
      expect(screen.queryByTestId('error')?.textContent).toBe(expectedError);
    },
  );

  it.each(['disabled', 'readOnly'] as const)(
    'does not commit item selection when root is %s and forced open',
    async (lockState) => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'forced-open-locked',
        lockState,
        onValueChange,
      });

      await user.click(screen.getByRole('option', { name: 'b', hidden: false }));

      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('option', { name: 'b', hidden: false })).not.toHaveAttribute(
        'data-selected',
      );
    },
  );

  describe('prop: modal', () => {
    it('should render an internal backdrop when `true`', async () => {
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'modal', modal: true });

      await user.click(screen.getByTestId('trigger'));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      const positioner = screen.getByTestId('positioner');
      expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
    });

    it('should not render an internal backdrop when `false`', async () => {
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'modal', modal: false });

      await user.click(screen.getByTestId('trigger'));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      const positioner = screen.getByTestId('positioner');
      expect(positioner.previousElementSibling).toBe(null);
    });
  });

  describe('prop: actionsRef (imperative methods via bind:this)', () => {
    it('unmounts the select when the `unmount` method is called', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'actions-unmount',
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      await user.click(trigger);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      await new Promise((resolve) => requestAnimationFrame(resolve));
      flushSync(() => actions.unmount());

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
    });

    it('clears scroll arrow visibility when manually unmounted', async () => {
      let actions!: { close: () => void; unmount: () => void };
      const user = userEvent.setup();
      render(SelectRootCoreHost, {
        mode: 'actions-scroll-arrows',
        onActionsReady: (a: { close: () => void; unmount: () => void }) => {
          actions = a;
        },
        onListNode: (node: HTMLElement) => {
          Object.defineProperties(node, {
            scrollTop: { configurable: true, value: 20, writable: true },
            scrollHeight: { configurable: true, value: 100 },
            clientHeight: { configurable: true, value: 50 },
          });
        },
      });

      await user.click(screen.getByRole('combobox'));

      const list = await screen.findByRole('listbox');
      fireEvent.scroll(list);

      const upArrow = screen.getByText('▲');
      const downArrow = screen.getByText('▼');

      await waitFor(() => {
        expect(upArrow).toHaveAttribute('data-visible');
      });
      await waitFor(() => {
        expect(downArrow).toHaveAttribute('data-visible');
      });

      await user.click(screen.getByRole('combobox'));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      flushSync(() => actions.unmount());

      await waitFor(() => {
        expect(upArrow).not.toHaveAttribute('data-visible');
      });
      await waitFor(() => {
        expect(downArrow).not.toHaveAttribute('data-visible');
      });
    });

    it('does not leave a tabbable option while closed and kept mounted after tabbing out', async () => {
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'actions-tab-out' });

      const trigger = screen.getByRole('combobox');
      await user.click(trigger);

      const option = await screen.findByRole('option', { name: '1' });
      option.focus();
      await waitFor(() => {
        expect(option).toHaveFocus();
      });
      expect(option).toHaveAttribute('tabindex', '0');

      await user.tab();

      await waitFor(() => {
        expect(screen.getByTestId('after')).toHaveFocus();
      });
      expect(screen.getByRole('listbox')).not.toHaveAttribute('data-open');
      expect(option).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('scroll arrows', () => {
    it('normalizes overlapping fractional scroll ranges when toggling scroll arrow visibility', async () => {
      let scrollTop = 0.4;
      render(SelectRootCoreHost, {
        mode: 'scroll-arrows-fractional',
        onListNode: (node: HTMLElement) => {
          Object.defineProperty(node, 'scrollTop', {
            configurable: true,
            get: () => scrollTop,
            set: (value: number) => {
              scrollTop = value;
            },
          });
          Object.defineProperty(node, 'scrollHeight', { value: 60.6, configurable: true });
          Object.defineProperty(node, 'clientHeight', { value: 60, configurable: true });
        },
      });

      const list = screen.getByRole('listbox');
      const upArrow = screen.getByText('▲');
      const downArrow = screen.getByText('▼');

      await waitFor(() => {
        expect(upArrow).toHaveAttribute('data-visible');
      });
      expect(downArrow).not.toHaveAttribute('data-visible');

      scrollTop = 0.2;
      fireEvent.scroll(list);

      await waitFor(() => {
        expect(downArrow).toHaveAttribute('data-visible');
      });
      expect(upArrow).not.toHaveAttribute('data-visible');
    });
  });

  describe('prop: disabled', () => {
    it('sets the disabled state', async () => {
      const handleOpenChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'disabled', onOpenChange: handleOpenChange });

      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('data-disabled');

      await user.keyboard('[Tab]');
      expect(document.activeElement).not.toBe(trigger);

      await user.click(trigger);
      expect(handleOpenChange.mock.calls.length).toBe(0);
    });

    it('updates the disabled state when the disabled prop changes', async () => {
      const handleOpenChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'disabled-toggle', onOpenChange: handleOpenChange });

      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('data-disabled');

      await user.keyboard('[Tab]');
      expect(document.activeElement).not.toBe(trigger);

      await user.click(trigger);
      expect(handleOpenChange.mock.calls.length).toBe(0);

      await user.click(screen.getByRole('button', { name: 'toggle' }));

      expect(trigger).not.toHaveAttribute('disabled');
      expect(trigger).not.toHaveAttribute('data-disabled');

      await user.keyboard('[Tab]');
      expect(trigger).toHaveFocus();

      await user.click(trigger);
      await waitFor(() => {
        expect(handleOpenChange.mock.calls.length).toBe(1);
      });
    });
  });

  describe('prop: readOnly', () => {
    it('sets the readOnly state', async () => {
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-basic' });

      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('aria-readonly', 'true');
      expect(trigger).toHaveAttribute('data-readonly');

      await user.keyboard('[Tab]');
      expect(trigger).toHaveFocus();
    });

    it('opens the popup when clicked', async () => {
      const handleOpenChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-popup', onOpenChange: handleOpenChange });

      await user.click(screen.getByTestId('trigger'));

      const listbox = await screen.findByRole('listbox');
      expect(listbox).toHaveAttribute('aria-readonly', 'true');
      expect(handleOpenChange.mock.calls.length).toBe(1);
    });

    it('marks the listbox as readonly when rendered with Select.List', async () => {
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-list' });

      await user.click(screen.getByTestId('trigger'));

      expect(await screen.findByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
    });

    it.each([
      { name: 'ArrowDown', key: '{ArrowDown}' },
      { name: 'Enter', key: '{Enter}' },
      { name: 'Space', key: '[Space]' },
    ])('opens the popup with $name', async ({ key }) => {
      const handleOpenChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-popup', onOpenChange: handleOpenChange });

      screen.getByTestId('trigger').focus();
      await user.keyboard(key);

      expect(await screen.findByRole('listbox')).not.toBe(null);
      expect(handleOpenChange.mock.calls.length).toBe(1);
    });

    it('does not commit a value when an item is clicked in a popup the user opened', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-popup', onValueChange: handleValueChange });

      await user.click(screen.getByTestId('trigger'));

      const optionB = await screen.findByRole('option', { name: 'b' });
      await user.click(optionB);

      expect(handleValueChange.mock.calls.length).toBe(0);
      expect(optionB).not.toHaveAttribute('data-selected');
      expect(screen.getByTestId('value').textContent).toBe('');
    });

    it('does not commit a value with Enter on a highlighted item', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-popup', onValueChange: handleValueChange });

      screen.getByTestId('trigger').focus();
      await user.keyboard('{ArrowDown}');
      await screen.findByRole('listbox');
      await user.keyboard('{Enter}');

      expect(handleValueChange.mock.calls.length).toBe(0);
      expect(screen.getByTestId('value').textContent).toBe('');
    });

    it('does not commit a value with typeahead on a closed trigger', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootCoreHost, { mode: 'readonly-typeahead', onValueChange: handleValueChange });

      screen.getByTestId('trigger').focus();
      await user.keyboard('b');

      expect(handleValueChange.mock.calls.length).toBe(0);
      expect(screen.getByTestId('value').textContent).toBe('');
    });
  });

  describe('prop: id', () => {
    it('sets the id on the trigger', () => {
      render(SelectRootCoreHost, { mode: 'id-test', id: 'test-id' });
      expect(screen.getByRole('combobox')).toHaveAttribute('id', 'test-id');
    });

    it('sets a hidden input id when name is not provided', () => {
      const { container } = render(SelectRootCoreHost, { mode: 'id-test', id: 'test-id' });
      const hiddenInput = container.querySelector('input');
      expect(hiddenInput).toHaveAttribute('id', 'test-id-hidden-input');
      expect(hiddenInput).not.toHaveAttribute('name');
    });

    it('does not set a hidden input id when name is provided', () => {
      render(SelectRootCoreHost, { mode: 'id-test', id: 'test-id', name: 'country' });
      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).toHaveAttribute('name', 'country');
      expect(hiddenInput).not.toHaveAttribute('id');
    });
  });

  describe('with Field.Root parent', () => {
    it('applies the root id to the trigger', () => {
      render(SelectRootCoreHost, { mode: 'field-parent-id' });

      expect(screen.getByTestId('trigger')).toHaveAttribute('id', 'test-id');
      expect(screen.getByTestId('label')).toHaveAttribute('for', 'test-id');
    });

    it('should receive disabled prop from Field.Root', () => {
      render(SelectRootCoreHost, { mode: 'field-parent-disabled' });
      expect(screen.getByTestId('trigger')).toHaveAttribute('disabled');
    });

    it('should receive name prop from Field.Root', () => {
      render(SelectRootCoreHost, { mode: 'field-parent-name' });
      expect(screen.getByRole('textbox', { hidden: true })).toHaveAttribute('name', 'field-select');
    });
  });

  it('resets selected index when value is set to null without a null item', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'null-reset' });

    await user.click(screen.getByText('initial'));

    await user.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getByTestId('value')).toHaveTextContent('1');

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByTestId('value')).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: 'null' }));
    expect(screen.getByTestId('value')).toHaveTextContent('initial');

    await user.click(screen.getByTestId('trigger'));
    await waitFor(() => {
      expect(screen.queryByRole('option', { name: '2' })).not.toHaveAttribute('data-selected', '');
    });
  });

  it('does not force-mount the popup on a programmatic value change', async () => {
    const user = userEvent.setup();
    render(SelectRootCoreHost, { mode: 'no-force-mount' });

    expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'set' }));

    expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0);
    expect(screen.getByTestId('items-value')).toHaveTextContent('Banana');
    expect(screen.getByTestId('plain-value')).toHaveTextContent('b');
  });
});
