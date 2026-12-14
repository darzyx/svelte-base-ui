import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { REASONS } from '../../internals/reasons.js';
import RootSelectionHost from './__fixtures__/RootSelectionHost.svelte';

describe('<Combobox.Root /> — selection behavior', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  describe('single', () => {
    it('fires onOpenChange once with reason item-press on mouse click', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(RootSelectionHost, { mode: 'single-basic', items: ['apple', 'banana'], onOpenChange });

      const input = screen.getByRole('combobox');
      await user.click(input);
      expect(screen.getByRole('listbox')).not.toBe(null);

      onOpenChange.mockClear();
      await user.click(screen.getByRole('option', { name: 'apple' }));

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      expect(onOpenChange.mock.calls.length).toBe(1);
      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
      expect(onOpenChange.mock.lastCall?.[1].event instanceof MouseEvent).toBe(true);
    });

    it('fires onOpenChange once with reason item-press on Enter selection', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(RootSelectionHost, { mode: 'single-basic', items: ['apple', 'banana'], onOpenChange });

      const input = screen.getByRole('combobox');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      onOpenChange.mockClear();
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      expect(onOpenChange.mock.calls.length).toBe(1);
      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
      expect(onOpenChange.mock.lastCall?.[1].event instanceof KeyboardEvent).toBe(true);
    });

    it('should auto-close popup after selection when open state is uncontrolled', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'single-basic', withTrigger: true });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');
      await user.click(trigger);

      expect(await screen.findByRole('listbox')).not.toBe(null);
      expect(input).toHaveAttribute('aria-expanded', 'true');

      const appleOption = await screen.findByText('apple');
      await user.click(appleOption);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });

    it('syncs selected index when items change after close', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'async-items' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.click(screen.getByRole('option', { name: 'Cherry' }));
      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const cherryOption = screen.getByRole('option', { name: 'Cherry' });
      expect(cherryOption).toHaveAttribute('data-selected', '');
    });

    it('should not auto-close popup when open state is controlled', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'single-basic', open: true, withTrigger: true });

      await user.click(screen.getByText('apple'));
      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('should show all items when query is empty with enhanced filter', () => {
      render(RootSelectionHost, { mode: 'single-basic', defaultOpen: true });

      expect(screen.queryByText('apple')).not.toBe(null);
      expect(screen.queryByText('banana')).not.toBe(null);
      expect(screen.queryByText('cherry')).not.toBe(null);
    });

    it('should show all items when query matches current selection', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'single-basic', defaultValue: 'apple', withTrigger: true });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);

      const appleOption = await screen.findByText('apple');
      await user.click(appleOption);

      expect(input).toHaveValue('apple');

      await user.click(trigger);

      expect(await screen.findByText('apple')).not.toBe(null);
      expect(await screen.findByText('banana')).not.toBe(null);
      expect(await screen.findByText('cherry')).not.toBe(null);
    });

    it('should reset input value to selected value when popup closes without selection', async () => {
      const user = userEvent.setup();
      const onInputValueChange = vi.fn();
      render(RootSelectionHost, {
        mode: 'single-basic',
        defaultValue: 'apple',
        withTrigger: true,
        onInputValueChange,
      });

      const input = screen.getByTestId('input');
      const trigger = screen.getByTestId('trigger');

      await user.click(trigger);
      const appleOption = await screen.findByText('apple');
      await user.click(appleOption);

      expect(input).toHaveValue('apple');

      await user.click(trigger);
      await user.type(input, 'xyz');
      expect(input).toHaveValue('applexyz');

      await user.click(document.body);

      await waitFor(() => expect(input).toHaveValue('apple'));
      expect(onInputValueChange.mock.lastCall?.[0]).toBe('apple');
      expect(onInputValueChange.mock.lastCall?.[1].reason).toBe('none');
    });

    it('should not auto-close during browser autofill', async () => {
      render(RootSelectionHost, { mode: 'single-basic', name: 'test', defaultOpen: true });

      expect(screen.getByRole('listbox')).not.toBe(null);

      const hiddenInput = screen.queryByRole('textbox', { hidden: true });
      fireEvent.change(hiddenInput!, { target: { value: 'apple' } });

      await Promise.resolve();

      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('does not navigate kept-mounted items while controlled closed', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, {
        mode: 'single-basic',
        items: ['apple', 'banana'],
        open: false,
        autoHighlight: true,
        keepMounted: true,
      });

      await user.type(screen.getByTestId('input'), 'banana');

      expect(screen.getByTestId('active-index')).toHaveTextContent('null');
      expect(screen.getByTestId('input')).not.toHaveAttribute('aria-activedescendant');
    });

    it('restores the selected item with the input outside the popup', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, {
        mode: 'single-basic',
        value: 'banana',
        defaultOpen: true,
      });

      const input = screen.getByTestId('input');
      await user.type(input, 'cherry');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'banana' })).toBe(null));

      await user.clear(input);

      const banana = await screen.findByRole('option', { name: 'banana' });
      await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
      expect(input).toHaveAttribute('aria-activedescendant', banana.id);
    });

    it('restores the selected item instead of the first item when clearing with autoHighlight', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, {
        mode: 'single-popup-input',
        defaultValue: 'banana',
        autoHighlight: true,
      });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');

      await user.type(input, 'a');
      const appleItem = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });

      await user.clear(input);

      const bananaItem = await screen.findByRole('option', { name: 'banana' });
      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('emits onItemHighlighted for the selected item when the query is cleared', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, {
        mode: 'single-popup-input',
        defaultValue: 'banana',
        onItemHighlighted,
      });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');

      await user.type(input, 'cherry');
      onItemHighlighted.mockClear();

      await user.clear(input);

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'banana',
          expect.objectContaining({ reason: REASONS.none, index: 1 }),
        );
      });
    });

    it('consumes a query-clear restore when the selected item is absent', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, { mode: 'absent-selected-query-clear', onItemHighlighted });

      const input = screen.getByTestId('input');
      await user.type(input, 'a');
      await waitFor(() => {
        expect(screen.getByTestId('active-index')).toHaveTextContent('0');
      });

      fireEvent.click(screen.getByRole('button', { name: 'Remove selected item' }));
      onItemHighlighted.mockClear();
      await user.clear(input);
      await waitFor(() => {
        expect(screen.getAllByRole('option')).toHaveLength(2);
      });
      expect(screen.getByTestId('active-index')).toHaveTextContent('null');
      expect(onItemHighlighted.mock.calls.some(([item]) => item === 'banana')).toBe(false);
    });

    it('clears selectedIndex when the value is cleared externally while closed (no items prop)', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'external-single-no-items' });

      const input = screen.getByTestId('input');

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('1');
      });

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(screen.getByTestId('external-clear'));
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('null');
      });

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('clears selectedIndex when the value is set to an unmatched value while closed (no items prop)', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'external-single-no-items' });

      const input = screen.getByTestId('input');

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('1');
      });

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(screen.getByTestId('external-unmatched'));
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('null');
      });

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('registers selectedIndex before opening with a keepMounted portal (no items prop)', async () => {
      render(RootSelectionHost, { mode: 'keep-mounted-no-items' });

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('1');
      });
    });

    it('does not highlight the previous item after the value changes while open (no items prop)', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, { mode: 'external-single-no-items', onItemHighlighted });

      const input = screen.getByTestId('input');

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('1');
      });

      fireEvent.click(screen.getByTestId('external-cherry'));
      await Promise.resolve();
      expect(screen.getByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });
      expect(screen.getByTestId('selected-index').textContent).toBe('2');

      onItemHighlighted.mockClear();
      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'cherry' })).toHaveAttribute(
          'data-highlighted',
        );
      });
      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(
        onItemHighlighted.mock.calls.some(([highlightedValue]) => highlightedValue === 'banana'),
      ).toBe(false);
    });

    it('re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop)', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, { mode: 'recreated-object-no-items', onItemHighlighted });

      const input = screen.getByTestId('input');

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'banana' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      fireEvent.click(screen.getByTestId('force'));
      await Promise.resolve();

      onItemHighlighted.mockClear();
      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);
      await Promise.resolve();

      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'banana' })).toHaveAttribute(
          'data-highlighted',
        );
      });
      expect(
        onItemHighlighted.mock.calls.some(([v]) => v && v.id !== undefined && v.id !== 2),
      ).toBe(false);
    });
  });

  describe('multiple', () => {
    it('should handle multiple selection', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(RootSelectionHost, { mode: 'multiple-inline', onValueChange: handleValueChange });

      const optionA = screen.getByRole('option', { name: 'a' });
      await user.click(optionA);

      expect(handleValueChange.mock.calls.length).toBe(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['a']);

      const optionB = screen.getByRole('option', { name: 'b' });
      await user.click(optionB);

      expect(handleValueChange.mock.calls.length).toBe(2);
      expect(handleValueChange.mock.calls[1]![0]).toEqual(['a', 'b']);
    });

    it('opens with an empty input and highlights the first selected item (input inside popup)', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, { mode: 'multiple-popup', onItemHighlighted });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      const appleItem = screen.getByRole('option', { name: 'apple' });
      const bananaItem = screen.getByRole('option', { name: 'banana' });

      expect(input).toHaveValue('');
      expect(appleItem).toHaveAttribute('aria-selected', 'true');
      expect(bananaItem).toHaveAttribute('aria-selected', 'true');
      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
      });
      await waitFor(() => {
        expect(screen.getByTestId('active-index')).toHaveTextContent('0');
      });
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'apple',
          expect.objectContaining({ reason: REASONS.none, index: 0 }),
        );
      });
    });

    it('anchors the highlight to the first selected item in rendered order regardless of value order', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, {
        mode: 'multiple-popup',
        defaultValue: ['banana', 'apple', 'cherry'],
      });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      const appleItem = screen.getByRole('option', { name: 'apple' });

      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
      });
      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('anchors the highlight to the first selected item with individually rendered items', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-individual-items' });

      const input = screen.getByTestId('input');
      await user.click(input);
      const appleItem = await screen.findByRole('option', { name: 'apple' });

      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
      });
      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('anchors to the first selected item in rendered order across groups', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-grouped-anchor' });

      const input = screen.getByTestId('input');
      await user.click(input);

      const spinachItem = await screen.findByRole('option', { name: 'spinach' });
      await waitFor(() => {
        expect(spinachItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', spinachItem.id);
      });
      expect(screen.getByRole('option', { name: 'plum' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('keeps the highlight on an item a controlled value refused to select', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-refused-controlled' });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');

      await user.type(input, 'banana');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
      });

      await user.click(screen.getByRole('option', { name: 'banana' }));
      await waitFor(() => {
        expect(input).toHaveValue('');
      });

      const bananaItem = await screen.findByRole('option', { name: 'banana' });
      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('data-highlighted');
      });
      expect(bananaItem).toHaveAttribute('aria-selected', 'false');
      expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('anchors to the first selected item when opened with the keyboard', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-popup', defaultValue: ['banana', 'cherry'] });

      const trigger = screen.getByTestId('trigger');
      await user.keyboard('{Tab}');
      expect(trigger).toHaveFocus();
      await user.keyboard('{ArrowDown}');

      const bananaItem = await screen.findByRole('option', { name: 'banana' });
      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('continues arrow navigation from the anchor rather than the top of the list', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-popup', defaultValue: ['banana', 'cherry'] });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      await waitFor(() => {
        expect(input).toHaveFocus();
      });
      const bananaItem = await screen.findByRole('option', { name: 'banana' });
      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('data-highlighted');
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'cherry' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('data-highlighted');
      });
    });

    it('keeps the toggled item highlighted when selecting with the keyboard while filtering', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-popup' });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');

      await user.type(input, 'cherry');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
      });

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'cherry' })).toHaveAttribute(
          'data-highlighted',
        );
      });

      await user.keyboard('{Enter}');
      await waitFor(() => {
        expect(input).toHaveValue('');
      });

      const cherryItem = await screen.findByRole('option', { name: 'cherry' });
      await waitFor(() => {
        expect(cherryItem).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('moves the anchor when the anchor item value changes', async () => {
      const { rerender } = render(RootSelectionHost, {
        mode: 'multiple-anchor-value-change',
        replaceApple: false,
      });

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('0');
      });

      await rerender({ mode: 'multiple-anchor-value-change', replaceApple: true });

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('2');
      });
    });

    it('moves the anchor to the next selected item when the anchor item leaves the list', async () => {
      const { rerender } = render(RootSelectionHost, {
        mode: 'multiple-anchor-item-removed',
        hideApple: false,
      });

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('0');
      });

      await rerender({ mode: 'multiple-anchor-item-removed', hideApple: true });

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('1');
      });
    });

    it('restores the anchor rather than the toggled item when deselecting while filtering', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-popup' });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');

      await user.type(input, 'banana');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
      });

      await user.click(screen.getByRole('option', { name: 'banana' }));
      await waitFor(() => {
        expect(input).toHaveValue('');
      });

      const appleItem = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
      expect(screen.getByTestId('active-index')).toHaveTextContent('0');
    });

    it('restores the highlight to the first selected item when clearing (input inside popup)', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, { mode: 'multiple-popup', onItemHighlighted });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');

      await user.type(input, 'banana');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
      });

      onItemHighlighted.mockClear();
      await user.clear(input);

      const appleItem = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
      });
      await waitFor(() => {
        expect(screen.getByTestId('active-index')).toHaveTextContent('0');
      });
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'apple',
          expect.objectContaining({ reason: REASONS.none, index: 0 }),
        );
      });
      expect(onItemHighlighted).toHaveBeenCalledTimes(1);
    });

    it('keeps the popup open and highlights the newly selected item after clearing its query', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, {
        mode: 'multiple-popup',
        defaultValue: ['apple'],
        onItemHighlighted,
      });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      await user.type(input, 'cherry');
      const cherryItem = await screen.findByRole('option', { name: 'cherry' });

      onItemHighlighted.mockClear();
      await user.click(cherryItem);

      await waitFor(() => {
        expect(input).toHaveValue('');
      });
      expect(screen.getByRole('listbox')).not.toBe(null);
      expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await waitFor(() => {
        expect(cherryItem).toHaveAttribute('aria-selected', 'true');
      });
      await waitFor(() => {
        expect(cherryItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-activedescendant', cherryItem.id);
      });
      await waitFor(() => {
        expect(screen.getByTestId('active-index')).toHaveTextContent('2');
      });
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'cherry',
          expect.objectContaining({ reason: REASONS.none, index: 2 }),
        );
      });
    });

    it('keeps the toggled item highlighted when deselecting a selected item', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-popup' });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      const appleItem = screen.getByRole('option', { name: 'apple' });
      const bananaItem = screen.getByRole('option', { name: 'banana' });

      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      await user.click(bananaItem);

      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('aria-selected', 'false');
      });
      expect(screen.getByRole('listbox')).not.toBe(null);
      expect(appleItem).toHaveAttribute('aria-selected', 'true');
      expect(appleItem).not.toHaveAttribute('data-highlighted');
      expect(bananaItem).toHaveAttribute('data-highlighted');
      expect(input).toHaveAttribute('aria-activedescendant', bananaItem.id);
      expect(screen.getByTestId('active-index')).toHaveTextContent('1');
    });

    it('clears the highlight when filtering deselects the only selected item', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-popup', defaultValue: ['banana'] });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      await user.type(input, 'banana');
      const bananaItem = await screen.findByRole('option', { name: 'banana' });

      await user.click(bananaItem);

      await waitFor(() => {
        expect(input).toHaveValue('');
      });
      await waitFor(() => {
        expect(bananaItem).toHaveAttribute('aria-selected', 'false');
      });
      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(screen.getByTestId('active-index')).toHaveTextContent('null');
      expect(
        screen.getAllByRole('option').some((item) => item.hasAttribute('data-highlighted')),
      ).toBe(false);
    });

    it('clears a closing query and restores the first selected item on reopen', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(RootSelectionHost, { mode: 'multiple-popup', onItemHighlighted });

      await user.click(screen.getByTestId('trigger'));
      const input = await screen.findByTestId('input');
      await user.type(input, 'cherry');
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
      });

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      onItemHighlighted.mockClear();
      await user.click(screen.getByTestId('trigger'));

      const reopenedInput = await screen.findByTestId('input');
      const appleItem = await screen.findByRole('option', { name: 'apple' });
      expect(reopenedInput).toHaveValue('');
      await waitFor(() => {
        expect(appleItem).toHaveAttribute('data-highlighted');
      });
      await waitFor(() => {
        expect(reopenedInput).toHaveAttribute('aria-activedescendant', appleItem.id);
      });
      await waitFor(() => {
        expect(screen.getByTestId('active-index')).toHaveTextContent('0');
      });
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenCalledWith(
          'apple',
          expect.objectContaining({ reason: REASONS.none, index: 0 }),
        );
      });
    });

    it('restores the highlight when clearing with the input outside the popup', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-outside-clear-restore' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await user.type(input, 'banana');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'apple' })).toBe(null));

      await user.clear(input);
      const apple = await screen.findByRole('option', { name: 'apple' });
      await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));
      expect(input).toHaveAttribute('aria-activedescendant', apple.id);
    });

    it('resets selectedIndex when clearing all selections while open', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-clear-all-open' });

      expect(screen.queryByRole('listbox')).toBe(null);

      await user.click(screen.getByTestId('input'));

      expect(await screen.findByRole('listbox')).not.toBe(null);
      expect(screen.getByTestId('selected-index').textContent).toBe('0');

      await user.click(screen.getByTestId('clear'));

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('null');
      });
    });

    it('re-syncs selectedIndex after an external controlled update when closing', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-resync-external' });

      const input = screen.getByTestId('input');
      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('0');
      });

      await user.click(screen.getByTestId('set-external'));
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('2');
      });
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('2');
      });
    });

    it('clears selectedIndex when all values are removed externally while closed (no items prop)', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-external-clear-no-items' });

      const input = screen.getByTestId('input');

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('0');
      });

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBe(null);
      });

      await user.click(screen.getByTestId('external-clear'));
      await waitFor(() => {
        expect(screen.getByTestId('selected-index').textContent).toBe('null');
      });

      await user.click(input);
      expect(await screen.findByRole('listbox')).not.toBe(null);

      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('should create multiple hidden inputs for form submission', () => {
      render(RootSelectionHost, { mode: 'multiple-hidden-inputs' });

      for (const item of ['a', 'b', 'c']) {
        const input = screen.getByDisplayValue(item);
        expect(input).toHaveAttribute('type', 'hidden');
        expect(input.tagName).toBe('INPUT');
      }
    });

    it('does not submit multiple values when disabled', () => {
      render(RootSelectionHost, { mode: 'multiple-disabled-form' });

      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(new FormData(form).getAll('x')).toEqual([]);
    });

    it('should handle disabled state with chips', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-chips-state', disabled: true });

      const chipA = screen.getByTestId('chip-a');
      const removeA = screen.getByTestId('remove-a');

      expect(chipA).toHaveAttribute('aria-disabled', 'true');
      expect(removeA).toHaveAttribute('aria-disabled', 'true');

      await user.click(removeA);
      expect(screen.getByTestId('chip-a')).not.toBe(null);
    });

    it('should handle readOnly state with chips', async () => {
      const user = userEvent.setup();
      render(RootSelectionHost, { mode: 'multiple-chips-state', readOnly: true });

      const chipA = screen.getByTestId('chip-a');
      const removeA = screen.getByTestId('remove-a');

      expect(chipA).toHaveAttribute('aria-readonly', 'true');

      await user.click(removeA);
      expect(screen.getByTestId('chip-a')).not.toBe(null);
    });
  });
});
