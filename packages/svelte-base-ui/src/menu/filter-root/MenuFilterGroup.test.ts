import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import MenuFilterBatchAHost from '../__fixtures__/MenuFilterBatchAHost.svelte';

describe('filtered menu groups', () => {
  it('hides a radio group, label included, when the query filters out all of its items', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'radio-group-hide' });

    const group = screen.getByTestId('sort-group');
    expect(group).not.toHaveAttribute('hidden');

    await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'rena');

    await waitFor(() => {
      expect(group).toHaveAttribute('hidden');
    });
    expect(screen.queryByText('Sort by')).not.toBeVisible();
  });

  it('hides a group whose kept-mounted filterable submenu has its own groups', async () => {
    const user = userEvent.setup();
    render(MenuFilterBatchAHost, { scenario: 'kept-mounted-submenu-group' });

    const group = screen.getByTestId('organize-group');
    expect(group).not.toHaveAttribute('hidden');

    await user.type(screen.getByRole('searchbox', { name: 'Filter actions' }), 'rena');

    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: 'Move to' })).toBe(null);
    });
    await waitFor(() => {
      expect(group).toHaveAttribute('hidden');
    });
  });
});
