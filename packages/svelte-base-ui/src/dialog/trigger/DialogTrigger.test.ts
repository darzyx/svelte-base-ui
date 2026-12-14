import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Dialog } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import DialogTriggerHost from './__fixtures__/DialogTriggerHost.svelte';

describe('<Dialog.Trigger />', () => {
  describeConformance(Dialog.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Dialog.Root,
    wrapperProps: { open: true, modal: false },
    renderTag: 'button',
    isButtonLike: true,
  }));

  it('throws a descriptive error without a root or handle', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      expect(() => {
        render(Dialog.Trigger);
      }).toThrow(
        'Base UI: <Dialog.Trigger> must be used within <Dialog.Root> or provided with a handle.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: disabled', () => {
    it('disables the dialog', async () => {
      const user = userEvent.setup();
      render(DialogTriggerHost, { scenario: 'disabled-native' });

      const trigger = screen.getByRole('button');
      expect(trigger).toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('data-disabled');

      await user.click(trigger);
      expect(screen.queryByText('title text')).toBe(null);

      await user.keyboard('[Tab]');
      expect(document.activeElement).not.toBe(trigger);
    });

    it('custom element', async () => {
      const user = userEvent.setup();
      render(DialogTriggerHost, { scenario: 'disabled-custom' });

      const trigger = screen.getByRole('button');
      expect(trigger).not.toHaveAttribute('disabled');
      expect(trigger).toHaveAttribute('data-disabled');
      expect(trigger).toHaveAttribute('aria-disabled', 'true');

      await user.click(trigger);
      expect(screen.queryByText('title text')).toBe(null);

      await user.keyboard('[Tab]');
      expect(document.activeElement).not.toBe(trigger);
    });
  });
});
