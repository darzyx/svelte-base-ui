import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import AutocompleteItemHost from '../__fixtures__/AutocompleteItemHost.svelte';

describe('<Autocomplete.Item />', () => {
  describe('prop: onclick', () => {
    it('calls onclick when clicked with a pointer', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(AutocompleteItemHost, { scenario: 'items-click', onItemClick: handleClick });

      const input = screen.getByTestId('input');
      await user.click(input);

      const option = screen.getByRole('option', { name: 'banana' });
      await user.click(option);

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('calls onclick when selected with Enter key (via root interaction)', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(AutocompleteItemHost, { scenario: 'items-enter', onItemClick: handleClick });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      // Move highlight to an option then press Enter to select it
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  it('does not expose data-selected when reopening after a value is chosen', async () => {
    const user = userEvent.setup();
    render(AutocompleteItemHost, { scenario: 'static-reopen' });

    const input = screen.getByTestId('input');

    await user.click(input);
    await user.click(screen.getByRole('option', { name: 'banana' }));
    await user.click(input);

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute('data-selected'),
    );
  });
});
