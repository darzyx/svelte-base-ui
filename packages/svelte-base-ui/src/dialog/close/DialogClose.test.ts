import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogPopupWrapper from '../popup/__fixtures__/DialogPopupWrapper.svelte';
import DialogCloseHost from './__fixtures__/DialogCloseHost.svelte';

describe('<Dialog.Close />', () => {
  describeConformance(Dialog.Close, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: DialogPopupWrapper,
    renderTag: 'button',
    isButtonLike: true,
    skipHydration: true,
  }));

  describe('prop: disabled', () => {
    it('disables the button', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();

      render(DialogCloseHost, {
        scenario: 'disabled-native',
        onOpenChange: handleOpenChange,
      });

      expect(handleOpenChange.mock.calls.length).toBe(0);

      const openButton = screen.getByText('Open');
      await user.click(openButton);

      expect(handleOpenChange.mock.calls.length).toBe(1);
      expect(handleOpenChange.mock.calls[0][0]).toBe(true);

      const closeButton = screen.getByText('Close');
      expect(closeButton).toHaveAttribute('disabled');
      expect(closeButton).toHaveAttribute('data-disabled');
      await user.click(closeButton);

      expect(handleOpenChange.mock.calls.length).toBe(1);
    });

    it('custom element', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();

      render(DialogCloseHost, {
        scenario: 'disabled-custom',
        onOpenChange: handleOpenChange,
      });

      expect(handleOpenChange.mock.calls.length).toBe(0);

      const openButton = screen.getByText('Open');
      await user.click(openButton);

      expect(handleOpenChange.mock.calls.length).toBe(1);
      expect(handleOpenChange.mock.calls[0][0]).toBe(true);

      const closeButton = screen.getByText('Close');
      expect(closeButton).not.toHaveAttribute('disabled');
      expect(closeButton).toHaveAttribute('data-disabled');
      expect(closeButton).toHaveAttribute('aria-disabled', 'true');
      await user.click(closeButton);

      expect(handleOpenChange.mock.calls.length).toBe(1);
    });
  });

  it('closes the dialog when undefined is passed to the `onclick` prop', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();

    render(DialogCloseHost, {
      scenario: 'undefined-onclick',
      onOpenChange: handleOpenChange,
    });

    expect(handleOpenChange.mock.calls.length).toBe(0);

    const openButton = screen.getByText('Open');
    await user.click(openButton);

    expect(handleOpenChange.mock.calls.length).toBe(1);
    expect(handleOpenChange.mock.calls[0][0]).toBe(true);

    const closeButton = screen.getByText('Close');
    await user.click(closeButton);

    expect(handleOpenChange.mock.calls.length).toBe(2);
    expect(handleOpenChange.mock.calls[1][0]).toBe(false);
  });

  it('does not close the dialog when the Base UI click handler is prevented', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();

    render(DialogCloseHost, {
      scenario: 'prevent-handler',
      onOpenChange: handleOpenChange,
    });

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.getByRole('dialog')).not.toBe(null);
    expect(handleOpenChange.mock.calls.length).toBe(0);
  });

  it('does not request another close when clicked after the dialog has closed', async () => {
    const handleOpenChange = vi.fn();
    const handleClick = vi.fn();

    render(DialogCloseHost, {
      scenario: 'closed-keep-mounted',
      onOpenChange: handleOpenChange,
      onclick: handleClick,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Close', hidden: true }));

    expect(handleClick.mock.calls.length).toBe(1);
    expect(handleOpenChange.mock.calls.length).toBe(0);
  });
});
