import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import MenuFilterBatchAHost from '../__fixtures__/MenuFilterBatchAHost.svelte';

describe('filtered Menu items', () => {
  it('keeps focus on the input when items are pressed', async () => {
    const user = userEvent.setup();
    const onItemClick = vi.fn();
    render(MenuFilterBatchAHost, { scenario: 'item-keep-focus', onItemClick });

    const input = screen.getByRole('searchbox', { name: 'Filter actions' });
    await user.click(input);

    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(input).toHaveFocus();
    expect(onItemClick).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('menuitem', { name: 'Open details' }));
    expect(input).toHaveFocus();

    const checkboxItem = screen.getByRole('menuitemcheckbox', { name: 'Show details' });
    await user.click(checkboxItem);
    expect(input).toHaveFocus();
    expect(checkboxItem).toHaveAttribute('aria-checked', 'true');

    const radioItem = screen.getByRole('menuitemradio', { name: 'Sort by date' });
    await user.click(radioItem);
    expect(input).toHaveFocus();
    expect(radioItem).toHaveAttribute('aria-checked', 'true');
  });

  describe('item text resolution', () => {
    it('matches text that a descendant rendered after the item registered', async () => {
      const user = userEvent.setup();
      const { rerender } = render(MenuFilterBatchAHost, {
        scenario: 'item-async-text',
        asyncText: 'Loading',
      });

      await rerender({ scenario: 'item-async-text', asyncText: 'Rename' });
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();

      await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'rename');

      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
      });
      expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    });

    it('stops matching text that a descendant no longer renders', async () => {
      const user = userEvent.setup();
      const { rerender } = render(MenuFilterBatchAHost, {
        scenario: 'item-async-text',
        asyncText: 'Rename',
      });

      await rerender({ scenario: 'item-async-text', asyncText: '' });
      await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'rename');

      await waitFor(() => {
        expect(screen.queryByTestId('async-item')).toBe(null);
      });
    });

    it('matches an item whose children are concatenated strings while it is filtered out', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchAHost, { scenario: 'item-array-children' });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await user.type(input, 'del');
      await waitFor(() => {
        expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBe(null);
      });

      await fireEvent.input(input, { target: { value: 'rena' } });

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
      });
      expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);
    });

    it('keeps the rendered text of a hidden item whose children render different text', async () => {
      const { rerender } = render(MenuFilterBatchAHost, {
        scenario: 'item-translate',
        value: '',
        tick: 0,
      });

      await rerender({ scenario: 'item-translate', value: 'usu', tick: 0 });
      expect(screen.queryByRole('menuitem', { name: 'Zmień nazwę' })).toBe(null);

      await rerender({ scenario: 'item-translate', value: 'usu', tick: 1 });

      await rerender({ scenario: 'item-translate', value: 'zmie', tick: 1 });
      expect(screen.getByRole('menuitem', { name: 'Zmień nazwę' })).toBeVisible();
      expect(screen.queryByRole('menuitem', { name: 'Usuń' })).toBe(null);
    });

    it('matches the new label of an item that changed while it was filtered out', async () => {
      const { rerender } = render(MenuFilterBatchAHost, {
        scenario: 'item-dynamic-label',
        value: '',
        itemLabel: 'Rename',
      });

      await rerender({ scenario: 'item-dynamic-label', value: 'del', itemLabel: 'Rename' });
      await rerender({ scenario: 'item-dynamic-label', value: 'del', itemLabel: 'Duplicate' });
      await rerender({ scenario: 'item-dynamic-label', value: 'dup', itemLabel: 'Duplicate' });

      expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toBeVisible();
    });
  });

  describe('disabled items', () => {
    it('keeps a disabled item reachable with the arrow keys', async () => {
      const user = userEvent.setup();
      render(MenuFilterBatchAHost, { scenario: 'item-disabled' });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('{ArrowDown}{ArrowDown}');

      expect(input).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('menuitem', { name: 'Archive' }).id,
      );
    });

    it('does not activate a highlighted disabled item with Enter', async () => {
      const user = userEvent.setup();
      const onDisabledClick = vi.fn();
      render(MenuFilterBatchAHost, { scenario: 'item-disabled', onDisabledClick });

      const input = screen.getByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => {
        expect(input).toHaveFocus();
      });

      await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

      expect(onDisabledClick).not.toHaveBeenCalled();
      expect(screen.getByRole('menu')).toBeVisible();
    });
  });
});
