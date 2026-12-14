import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from './__fixtures__/DialogPopupWrapper.svelte';
import DialogPopupHost from './__fixtures__/DialogPopupHost.svelte';

describe('<Dialog.Popup />', () => {
  describeConformance(Dialog.Popup, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: DialogPopupWrapper,
    wrapperProps: { withPopup: false },
    skipHydration: true,
  }));

  it('throws a descriptive error when rendered outside <Dialog.Root>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => {
        render(Dialog.Popup);
      }).toThrow(
        'Base UI: DialogRootContext is missing. Dialog parts must be placed within <Dialog.Root>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: keepMounted', () => {
    it('should keep the dialog mounted when keepMounted=true', () => {
      render(DialogPopupHost, { scenario: 'keep-mounted', keepMounted: true });

      const popup = screen.getByRole('dialog', { hidden: true });
      expect(popup).toBeInTheDocument();
      expect(popup).toHaveAttribute('hidden');
    });

    it.each([
      { name: 'false', keepMounted: false },
      { name: 'undefined', keepMounted: undefined },
    ])('should not keep the dialog mounted when keepMounted=$name', ({ keepMounted }) => {
      render(DialogPopupHost, { scenario: 'keep-mounted', keepMounted });

      expect(screen.queryByRole('dialog', { hidden: true })).toBe(null);
    });
  });

  describe('prop: initialFocus', () => {
    it('focuses the popup itself rather than inner content when opened by touch', async () => {
      render(DialogPopupHost, { scenario: 'touch-initial-focus' });

      const trigger = screen.getByText('Open');
      fireEvent.pointerDown(trigger, { pointerType: 'touch' });
      fireEvent.click(trigger, { detail: 1 });

      await waitFor(() => {
        expect(screen.getByTestId('dialog')).toHaveFocus();
      });
      expect(screen.getByTestId('input')).not.toHaveFocus();
    });
  });

  describe('prop: finalFocus', () => {
    it('respects finalFocus when initialFocus points outside the popup', async () => {
      const user = userEvent.setup();
      render(DialogPopupHost, { scenario: 'final-focus-explicit' });

      await user.click(screen.getByText('Open'));

      await waitFor(() => {
        expect(screen.getByTestId('initial-outside')).toHaveFocus();
      });

      await user.click(screen.getByText('Close'));

      await waitFor(() => {
        expect(screen.getByTestId('final-outside')).toHaveFocus();
      });
    });

    it('moves final focus to trigger if initialFocus points outside the popup and finalFocus is not specified', async () => {
      const user = userEvent.setup();
      render(DialogPopupHost, { scenario: 'final-focus-default' });

      await user.click(screen.getByText('Open'));

      await waitFor(() => {
        expect(screen.getByTestId('initial-outside')).toHaveFocus();
      });

      await user.click(screen.getByText('Close'));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
      });
    });
  });

  describe('style hooks', () => {
    it('adds the `nested` and `nested-dialog-open` style hooks if a dialog has a parent dialog', () => {
      render(DialogPopupHost, { scenario: 'style-hooks-dialog' });

      const parentDialog = screen.getByTestId('parent-dialog');
      const nestedDialog = screen.getByTestId('nested-dialog');

      expect(parentDialog).not.toHaveAttribute('data-nested');
      expect(nestedDialog).toHaveAttribute('data-nested');

      expect(parentDialog).toHaveAttribute('data-nested-dialog-open');
      expect(nestedDialog).not.toHaveAttribute('data-nested-dialog-open');
    });

    it('adds the `nested` and `nested-dialog-open` style hooks if a dialog has a parent alert dialog', () => {
      render(DialogPopupHost, { scenario: 'style-hooks-alert-dialog' });

      const parentDialog = screen.getByTestId('parent-dialog');
      const nestedDialog = screen.getByTestId('nested-dialog');

      expect(parentDialog).not.toHaveAttribute('data-nested');
      expect(nestedDialog).toHaveAttribute('data-nested');

      expect(parentDialog).toHaveAttribute('data-nested-dialog-open');
      expect(nestedDialog).not.toHaveAttribute('data-nested-dialog-open');
    });
  });
});
