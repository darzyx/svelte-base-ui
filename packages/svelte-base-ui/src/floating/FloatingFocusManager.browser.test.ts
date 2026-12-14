import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import FFMExtendedHost from './__fixtures__/FFMExtendedHost.svelte';

afterEach(() => {
  cleanup();
});

describe('FloatingFocusManager (browser)', () => {
  describe('prop: restoreFocus', () => {
    test('true: restores focus to nearest tabbable element if currently focused element is removed', async () => {
      render(FFMExtendedHost, { props: { scenario: 'restore-focus', restoreFocus: true } });

      await userEvent.click(screen.getByTestId('reference'));

      const two = screen.getByRole('button', { name: 'two' });
      const three = screen.getByRole('button', { name: 'three' });
      const remove = screen.getByText('remove');

      await waitFor(() => {
        expect(two).toHaveFocus();
      });

      await fireEvent.click(remove);

      await waitFor(() => {
        expect(three).toHaveFocus();
      });
    });

    test('false: does not restore focus to nearest tabbable element if currently focused element is removed', async () => {
      render(FFMExtendedHost, { props: { scenario: 'restore-focus', restoreFocus: false } });

      await userEvent.click(screen.getByTestId('reference'));

      const two = screen.getByRole('button', { name: 'two' });
      const remove = screen.getByText('remove');

      await waitFor(() => {
        expect(two).toHaveFocus();
      });

      await fireEvent.click(remove);

      await waitFor(() => {
        expect(document.body).toHaveFocus();
      });
    });
  });
});
