import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import userEvent from '@testing-library/user-event';
import SelectRootDynamicHost from '../__fixtures__/SelectRootDynamicHost.svelte';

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

describe('<Select.Root /> dynamic items, typeahead, multiple, equality, hover, groups, opening', () => {
  describe('dynamic items', () => {
    it('skips null items when navigating', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootDynamicHost, { mode: 'dyn-skip-null' });

      const trigger = screen.getByText('Toggle');
      flushSync(() => trigger.focus());

      await user.keyboard('{ArrowDown}');
      await vi.advanceTimersByTimeAsync(10);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');

      expect(screen.queryByRole('option', { name: 'Share' })).toHaveFocus();
    });

    it('unselects the selected item if removed', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(SelectRootDynamicHost, { mode: 'dyn-unselect-removed' });

      const trigger = screen.getByText('Toggle');
      flushSync(() => trigger.focus());
      await user.keyboard('{ArrowDown}');

      expect(screen.queryByRole('option', { name: 'a' })).toHaveAttribute('data-selected');
      expect(screen.getByTestId('value')).toHaveTextContent('a');

      fireEvent.click(screen.getByText('Remove'));
      await flushMicrotasks();

      expect(screen.queryByRole('option', { name: 'b' })).not.toHaveAttribute('data-selected');

      fireEvent.click(screen.getByText('Add'));
      await flushMicrotasks();

      expect(screen.queryByRole('option', { name: 'a' })).not.toHaveAttribute('data-selected');
    });

    it('resets the value when the selected item is replaced and the item count is unchanged', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-replace-same-count', onValueChange });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveTextContent('c');

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeVisible();
      });

      fireEvent.click(screen.getByTestId('swap'));

      await waitFor(() => {
        expect(onValueChange.mock.lastCall?.[0]).toBe(null);
      });
      expect(trigger).not.toHaveTextContent('c');
    });

    it('resets the value when every item is replaced and the item count is unchanged', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-replace-all-same-count', onValueChange });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeVisible();
      });

      fireEvent.click(screen.getByTestId('swap'));

      await waitFor(() => {
        expect(onValueChange.mock.lastCall?.[0]).toBe(null);
      });
    });

    it('keeps the value when the items are only reordered', async () => {
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-reorder', onValueChange });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeVisible();
      });

      fireEvent.click(screen.getByTestId('reorder'));

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-selected', '');
      });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(trigger).toHaveTextContent('c');
    });

    it('resets to default when the selected item is removed from the list', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-reset-to-default' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await user.click(await screen.findByRole('option', { name: 'c' }));

      await user.click(screen.getByTestId('remove-c'));

      await waitFor(() => {
        expect(trigger).toHaveTextContent('b');
      });

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');
      });
    });

    it('resets via onValueChange and does not break in controlled mode when the selected item is removed', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-controlled-removed' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveTextContent('c');

      await user.click(screen.getByTestId('remove-c'));
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeVisible();
      });

      const options = await screen.findAllByRole('option');
      options.forEach((opt) => {
        expect(opt).not.toHaveAttribute('data-selected');
      });
    });

    it('falls back to null when both selected and initial default are removed (uncontrolled)', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-fallback-null-uncontrolled' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await user.click(await screen.findByRole('option', { name: 'c' }));

      await user.click(screen.getByTestId('remove-b'));
      await user.click(screen.getByTestId('remove-c'));

      await waitFor(() => {
        expect(trigger).toHaveTextContent('');
      });

      await user.click(trigger);
      const options = await screen.findAllByRole('option');
      options.forEach((opt) => {
        expect(opt).not.toHaveAttribute('data-selected');
      });
    });

    it('falls back to null when both selected and initial default are removed (controlled)', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'dyn-fallback-null-controlled' });

      const trigger = screen.getByTestId('trigger');
      await user.click(screen.getByTestId('remove-b'));
      await user.click(screen.getByTestId('remove-c'));

      await user.click(trigger);
      const options = await screen.findAllByRole('option');
      options.forEach((opt) => {
        expect(opt).not.toHaveAttribute('data-selected');
      });
    });
  });

  describe('typeahead', () => {
    it('matches an item by its label when the rendered text differs', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-label-differs' });

      flushSync(() => screen.getByTestId('trigger').focus());
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Option 1' })).toHaveFocus();
      });

      await user.keyboard('fr');

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Option 2' })).toHaveFocus();
      });
    });

    it('starts a new search after focus leaves the select', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-new-search-after-blur' });

      const trigger = screen.getByTestId('trigger');
      flushSync(() => trigger.focus());
      // Wait for trigger's 0ms forceMount timer so closed-trigger items are registered
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('b');
      expect(screen.getByTestId('value').textContent).toBe('banana');

      flushSync(() => {
        screen.getByTestId('outside').focus();
        trigger.focus();
      });
      await user.keyboard('a');

      expect(screen.getByTestId('value').textContent).toBe('avocado');
    });

    it('skips disabled items and commits the next match via typeahead on a closed trigger', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-skip-disabled-closed' });

      const trigger = screen.getByTestId('trigger');
      const valueEl = screen.getByTestId('value');

      flushSync(() => trigger.focus());
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('a');
      expect(valueEl.textContent).toBe('avocado');
    });

    it('commits typeahead on a closed trigger when items are provided', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-items-provided-closed' });

      const trigger = screen.getByTestId('trigger');
      const valueEl = screen.getByTestId('value');

      flushSync(() => trigger.focus());
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('c');
      expect(valueEl.textContent).toBe('Cherry');
    });

    it('commits nothing when the only typeahead match is disabled (closed trigger)', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-only-match-disabled' });

      const trigger = screen.getByTestId('trigger');
      const valueEl = screen.getByTestId('value');

      flushSync(() => trigger.focus());
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('b');
      expect(valueEl.textContent).toBe('');
    });

    it('does not let a disabled double-letter item block rapid cycling among enabled matches', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-disabled-double-letter' });

      const trigger = screen.getByTestId('trigger');
      const valueEl = screen.getByTestId('value');

      flushSync(() => trigger.focus());
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('a');
      expect(valueEl.textContent).toBe('apple');
      await user.keyboard('a');
      expect(valueEl.textContent).toBe('avocado');
    });

    it('starts from the first match after value reset (closed)', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-first-match-after-reset' });

      const trigger = screen.getByTestId('trigger');
      const valueEl = screen.getByTestId('value');
      const resetBtn = screen.getByTestId('reset');

      flushSync(() => trigger.focus());
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('a');
      expect(valueEl.textContent).toBe('a1');

      await user.click(resetBtn);

      flushSync(() => trigger.focus());
      await user.keyboard('a');
      expect(valueEl.textContent).toBe('a1');
    });

    it('does not jump matches after a closed-state value reset', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'ta-no-jump-after-reset' });

      const trigger = screen.getByTestId('trigger');
      const valueEl = screen.getByTestId('value');
      const setCarButton = screen.getByTestId('set-car');

      expect(valueEl.textContent).toBe('dog');

      await user.click(setCarButton);
      expect(valueEl.textContent).toBe('car');

      flushSync(() => trigger.focus());
      await waitFor(() => {
        expect(screen.queryByRole('listbox', { hidden: true })).not.toBe(null);
      });

      await user.keyboard('c');
      expect(valueEl.textContent).toBe('cat');

      await user.keyboard('a');
      expect(valueEl.textContent).toBe('cat');
    });
  });

  describe('prop: multiple', () => {
    it('removes selections that no longer exist', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-remove-missing' });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      });
      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-selected', '');

      await user.click(screen.getByTestId('remove-c'));
      await user.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      });
      expect(screen.queryByRole('option', { name: 'c' })).toBe(null);

      await user.click(screen.getByTestId('remove-a'));
      await user.click(trigger);

      const options = await screen.findAllByRole('option');
      options.forEach((opt) => {
        expect(opt).not.toHaveAttribute('data-selected');
      });
    });

    it('removes selections replaced without changing the item count', async () => {
      const onValueChange = vi.fn();
      render(SelectRootDynamicHost, { mode: 'multi-replace-same-count', onValueChange });

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-selected', '');

      fireEvent.click(screen.getByRole('button', { name: 'Replace C with D' }));

      await waitFor(() => {
        expect(onValueChange.mock.lastCall?.[0]).toEqual(['a']);
      });
      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'd' })).not.toHaveAttribute('data-selected');
    });

    it('should allow multiple selections when multiple is true', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-allow', onValueChange: handleValueChange });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await flushMicrotasks();

      const optionA = await screen.findByRole('option', { name: 'a' });
      await user.click(optionA);
      await flushMicrotasks();

      expect(handleValueChange.mock.calls[0]![0]).toEqual(['a']);
      expect(optionA).toHaveAttribute('data-selected', '');

      const optionB = screen.getByRole('option', { name: 'b' });
      await user.click(optionB);
      await flushMicrotasks();

      expect(handleValueChange.mock.calls[1]![0]).toEqual(['a', 'b']);
      expect(optionA).toHaveAttribute('data-selected', '');
      expect(optionB).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('keeps the selection when items are added and none of the selected ones are removed', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootDynamicHost, {
        mode: 'multi-keep-on-add',
        onValueChange: handleValueChange,
      });

      expect(await screen.findByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');

      await user.click(screen.getByTestId('add'));

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'c' })).not.toBe(null);
      });

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
    });

    it('should deselect items when clicked again in multiple mode', async () => {
      const handleValueChange = vi.fn();
      const user = userEvent.setup();
      render(SelectRootDynamicHost, {
        mode: 'multi-deselect',
        onValueChange: handleValueChange,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await flushMicrotasks();

      const optionA = await screen.findByRole('option', { name: 'a' });
      const optionB = screen.getByRole('option', { name: 'b' });

      expect(optionA).toHaveAttribute('data-selected', '');
      expect(optionB).toHaveAttribute('data-selected', '');

      await user.click(optionA);
      await flushMicrotasks();

      expect(handleValueChange.mock.calls[0]![0]).toEqual(['b']);
      expect(optionA).not.toHaveAttribute('data-selected');
      expect(optionB).toHaveAttribute('data-selected', '');
    });

    it('should update selected items when the controlled value prop changes while open', async () => {
      const { rerender } = render(SelectRootDynamicHost, {
        mode: 'multi-controlled-update-open',
        value: ['a', 'b'],
      });

      fireEvent.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');

      await rerender({ value: ['b'] });

      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'a' })).not.toHaveAttribute('data-selected');
    });

    it('keeps the active index on a deselected item in multiple mode', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-keep-active-on-deselect' });

      await user.click(screen.getByTestId('trigger'));
      const optionB = await screen.findByRole('option', { name: 'b' });

      await user.click(optionB);
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });

      await user.click(optionB);
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
    });

    it('highlights the first selected item in rendered order regardless of value order', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-highlight-rendered-order' });

      await user.click(screen.getByTestId('trigger'));

      const optionA = await screen.findByRole('option', { name: 'a' });
      await waitFor(() => {
        expect(optionA).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-highlighted');
      expect(screen.getByRole('option', { name: 'c' })).not.toHaveAttribute('data-highlighted');
    });

    it('re-elects the anchor when the anchor item value changes in place', async () => {
      const user = userEvent.setup();
      const { rerender } = render(SelectRootDynamicHost, {
        mode: 'multi-re-elect-anchor-in-place',
        replaceA: false,
      });

      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);
      await screen.findByRole('option', { name: 'a' });
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await rerender({ replaceA: true });
      await user.click(trigger);

      const optionC = await screen.findByRole('option', { name: 'c' });
      await waitFor(() => {
        expect(optionC).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'x' })).not.toHaveAttribute('data-highlighted');
    });

    it('moves the anchor to the next selected item when the anchor item leaves the list', async () => {
      const user = userEvent.setup();
      const { rerender } = render(SelectRootDynamicHost, {
        mode: 'multi-move-anchor-on-leave',
        trimmed: false,
      });

      await user.click(screen.getByTestId('trigger'));
      await screen.findByRole('option', { name: 'a' });
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await rerender({ trimmed: true });
      await user.click(screen.getByTestId('trigger'));

      const optionB = await screen.findByRole('option', { name: 'b' });
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'c' })).not.toHaveAttribute('data-highlighted');
    });

    it('re-anchors backwards when a new isItemEqualToValue identity re-runs every item', async () => {
      const user = userEvent.setup();
      const { rerender } = render(SelectRootDynamicHost, {
        mode: 'multi-re-anchor-backwards',
        value: [{ id: 2 }, { id: 3 }],
      });

      await user.click(screen.getByTestId('trigger'));
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'opt-2' })).toHaveAttribute('data-highlighted');
      });
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await rerender({ value: [{ id: 0 }, { id: 1 }] });
      await user.click(screen.getByTestId('trigger'));

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'opt-0' })).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'opt-1' })).not.toHaveAttribute('data-highlighted');
    });

    it('anchors to the first selected item when opened with the keyboard', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-anchor-keyboard' });

      await user.keyboard('{Tab}');
      expect(screen.getByTestId('trigger')).toHaveFocus();
      await user.keyboard('{ArrowDown}');

      const optionB = await screen.findByRole('option', { name: 'b' });
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'c' })).not.toHaveAttribute('data-highlighted');
    });

    it('continues arrow navigation from the anchor rather than the top of the list', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-continue-arrows' });

      await user.click(screen.getByTestId('trigger'));
      const optionB = await screen.findByRole('option', { name: 'b' });
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(optionB).toHaveFocus();
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-highlighted');
      });

      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
    });

    it('keeps the highlight on an item deselected with the keyboard', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-keep-highlight-keyboard-deselect' });

      await user.click(screen.getByTestId('trigger'));
      const optionB = await screen.findByRole('option', { name: 'b' });
      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(optionB).toHaveFocus();
      });

      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(optionB).toHaveAttribute('aria-selected', 'false');
      });
      expect(optionB).toHaveAttribute('data-highlighted');
    });

    it('anchors to the first selected item in rendered order across groups', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-anchor-groups' });

      await user.click(screen.getByTestId('trigger'));

      const spinachItem = await screen.findByRole('option', { name: 'spinach' });
      await waitFor(() => {
        expect(spinachItem).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'plum' })).not.toHaveAttribute('data-highlighted');
    });

    it('should handle defaultValue as array in multiple mode', async () => {
      render(SelectRootDynamicHost, { mode: 'multi-default-array' });

      fireEvent.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-selected');
      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-selected', '');
    });

    it('should serialize multiple values correctly for form submission', () => {
      const { container } = render(SelectRootDynamicHost, { mode: 'multi-serialize-form' });

      const hiddenInputs = container.querySelectorAll(
        '[name="select"]',
      ) as NodeListOf<HTMLInputElement>;
      expect(hiddenInputs).toHaveLength(2);
      const values = Array.from(hiddenInputs).map((input) => input.value);
      expect(values).toEqual(['a', 'c']);
    });

    it('should serialize empty array as empty string in multiple mode', () => {
      const { container } = render(SelectRootDynamicHost, { mode: 'multi-serialize-empty' });

      const namedHiddenInputs = container.querySelectorAll('[name="select"]');
      expect(namedHiddenInputs).toHaveLength(0);

      const mainInput = container.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
      expect(mainInput).not.toBe(null);
      expect(mainInput?.value).toBe('');
    });

    it('does not mark the hidden input as required when selection exists', () => {
      render(SelectRootDynamicHost, { mode: 'multi-required-filled' });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput).not.toHaveAttribute('required');
    });

    it('keeps the hidden input required when no selection exists', () => {
      render(SelectRootDynamicHost, { mode: 'multi-required-empty' });

      const hiddenInput = screen.getByRole('textbox', { hidden: true });
      expect(hiddenInput).not.toBe(null);
      expect(hiddenInput).toHaveAttribute('required');
    });

    it('should not close popup when selecting items in multiple mode', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'multi-no-close' });

      await user.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });

      await user.click(await screen.findByRole('option', { name: 'a' }));
      await flushMicrotasks();
      expect(screen.getByRole('listbox')).not.toBe(null);

      await user.click(screen.getByRole('option', { name: 'b' }));
      await flushMicrotasks();
      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('should close popup in single select mode', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'single-close' });

      await user.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.getByRole('listbox')).not.toBe(null);
      });

      await user.click(await screen.findByRole('option', { name: 'a' }));
      await flushMicrotasks();

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
    });

    it('should update selected items when value prop changes', async () => {
      const { rerender } = render(SelectRootDynamicHost, {
        mode: 'multi-value-prop-update',
        value: ['a'],
      });

      fireEvent.click(screen.getByTestId('trigger'));
      await flushMicrotasks();

      expect(await screen.findByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-selected');

      await rerender({ value: ['a', 'b', 'c'] });

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-selected', '');
    });
  });

  describe('prop: isItemEqualToValue', () => {
    it('matches object values using the provided comparator', async () => {
      render(SelectRootDynamicHost, { mode: 'eq-comparator' });

      const trigger = screen.getByTestId('trigger');
      expect(trigger).toHaveTextContent('Bob');

      fireEvent.click(trigger);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('data-selected', '');
      });
    });

    it('matches object values when the popup is mounted on the initial render', () => {
      render(SelectRootDynamicHost, { mode: 'eq-initial-open' });

      expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'Alice' })).not.toHaveAttribute('data-selected');
    });

    it('passes item as the first comparator argument in multiple mode', async () => {
      render(SelectRootDynamicHost, { mode: 'eq-first-arg-multiple' });

      const option = screen.getByRole('option', { name: 'Bob' });
      expect(option).toHaveAttribute('data-selected', '');

      fireEvent.click(option);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Bob' })).not.toHaveAttribute('data-selected');
      });
    });
  });

  describe('prop: highlightItemOnHover', () => {
    it('highlights an item on mouse move by default', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'hover-default' });

      const optionB = screen.getByRole('option', { name: 'b' });
      await user.hover(optionB);

      await waitFor(() => {
        expect(optionB).toHaveAttribute('data-highlighted');
      });
    });

    it('does not highlight items from mouse movement when disabled', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'hover-disabled' });

      const optionB = screen.getByRole('option', { name: 'b' });
      await user.hover(optionB);
      await flushMicrotasks();

      expect(optionB).not.toHaveAttribute('data-highlighted');
    });

    it('does not remove highlight when mousing out of popup when disabled', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'hover-disabled' });

      const optionA = screen.getByRole('option', { name: 'a' });
      await user.hover(optionA);

      const popup = screen.getByRole('listbox');
      await waitFor(() => {
        expect(popup).toHaveFocus();
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(optionA).toHaveAttribute('data-highlighted');
      });

      await user.unhover(popup);
      await waitFor(() => {
        expect(optionA).toHaveAttribute('data-highlighted');
      });
    });
  });

  describe('groups', () => {
    it('navigates across groups without stopping on labels or separators', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'groups-nav' });

      flushSync(() => screen.getByTestId('trigger').focus());
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'apple' })).toHaveFocus();
      });

      await user.keyboard('{ArrowDown}{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'carrot' })).toHaveFocus();
      });

      await user.keyboard('{End}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'leek' })).toHaveFocus();
      });

      await user.keyboard('{Home}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'apple' })).toHaveFocus();
      });
    });
  });

  describe('opening', () => {
    it('does not carry an ArrowUp opening over to a later pointer opening', async () => {
      const user = userEvent.setup();
      render(SelectRootDynamicHost, { mode: 'opening-no-carry-arrow-up' });

      const trigger = screen.getByTestId('trigger');
      flushSync(() => trigger.focus());
      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();
      });
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });

      await user.click(screen.getByTestId('clear'));
      await user.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toHaveFocus();
      });

      expect(screen.getByRole('option', { name: 'c' })).not.toHaveAttribute('data-highlighted');
    });
  });

  describe('trigger render cost', () => {
    it('does not re-render the trigger while navigating the list', async () => {
      let triggerRenders = 0;
      const user = userEvent.setup();
      render(SelectRootDynamicHost, {
        mode: 'trigger-render-cost',
        onTriggerRender: () => {
          triggerRenders += 1;
        },
      });

      await user.click(screen.getByRole('combobox'));
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBe(null);
      });
      await flushMicrotasks();

      triggerRenders = 0;
      await user.keyboard('[ArrowDown][ArrowDown][ArrowDown]');
      await flushMicrotasks();

      expect(triggerRenders).toBe(0);
    });
  });
});
