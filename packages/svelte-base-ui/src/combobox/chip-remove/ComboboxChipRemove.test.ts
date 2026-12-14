import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ChipRemoveHost from './__fixtures__/ChipRemoveHost.svelte';

describe('<Combobox.ChipRemove />', () => {
  describeConformance(Combobox.ChipRemove, () => ({
    refInstanceof: window.HTMLButtonElement,
    isButtonLike: true,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-chip' },
  }));

  it('throws a descriptive error when rendered outside <Combobox.Chip>', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(ChipRemoveHost, { mode: 'outside-chip' })).toThrow(
        'Base UI: ComboboxChipContext is missing. ComboboxChip parts must be placed within <Combobox.Chip>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  describe('prop: disabled', () => {
    it('should render aria-disabled attribute when disabled', () => {
      render(ChipRemoveHost, { mode: 'single-chip', disabled: true });
      expect(screen.getByTestId('remove')).toHaveAttribute('aria-disabled', 'true');
    });

    it('should not remove chip when disabled', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipRemoveHost, { disabled: true, onValueChange: handleValueChange });

      await user.click(screen.getByTestId('remove-apple'));

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('chip-apple')).not.toBe(null);
    });
  });

  describe('prop: readOnly', () => {
    it('should not remove chip when readOnly', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipRemoveHost, { readOnly: true, onValueChange: handleValueChange });

      await user.click(screen.getByTestId('remove-apple'));

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('chip-apple')).not.toBe(null);
    });

    it('should be focusable but not functional when readOnly', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'single-chip', readOnly: true });

      const remove = screen.getByTestId('remove');
      remove.focus();
      expect(remove).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(screen.getByTestId('remove')).not.toBe(null);
    });
  });

  describe('interaction behavior', () => {
    it('should remove chip on click when enabled', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipRemoveHost, { onValueChange: handleValueChange });

      await user.click(screen.getByTestId('remove-apple'));

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['banana']);
    });

    it('should focus input after removing chip', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'single-chip', defaultValue: ['apple'] });

      await user.click(screen.getByTestId('remove'));
      expect(screen.getByTestId('input')).toHaveFocus();
    });

    it('should keep the popup open while removing a chip', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'keep-open' });

      await user.click(screen.getByRole('button', { name: 'Open' }));
      await screen.findByRole('listbox');

      await user.click(screen.getByTestId('remove'));

      await screen.findByRole('listbox');
      expect(screen.getByTestId('input')).toHaveFocus();
    });

    it('keeps a popup input focused when removing a chip rendered outside the popup', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'popup-input' });

      await user.click(screen.getByRole('combobox'));
      const input = await screen.findByTestId('input');
      await waitFor(() => expect(input).toHaveFocus());

      await user.click(screen.getByTestId('remove-apple'));

      expect(screen.queryByTestId('remove-apple')).toBe(null);
      expect(screen.getByRole('dialog')).not.toBe(null);
      expect(input).toHaveFocus();
      expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
    });

    it('should prevent event propagation', async () => {
      const user = userEvent.setup();
      const handleChipClick = vi.fn();
      const handleRemoveClick = vi.fn();
      render(ChipRemoveHost, {
        mode: 'single-chip',
        defaultValue: ['apple'],
        onChipClick: handleChipClick,
        onRemoveClick: handleRemoveClick,
      });

      await user.click(screen.getByTestId('remove'));

      expect(handleRemoveClick).toHaveBeenCalledTimes(1);
      expect(handleChipClick).not.toHaveBeenCalled();
    });

    it('allows click and keyboard events to propagate when requested', async () => {
      const user = userEvent.setup();
      const handleChipClick = vi.fn();
      const handleChipKeyDown = vi.fn();
      render(ChipRemoveHost, {
        mode: 'single-chip',
        defaultValue: ['apple'],
        onValueChange: (_v: string[], details: { allowPropagation: () => void }) => {
          details.allowPropagation();
        },
        onChipClick: handleChipClick,
        onChipKeyDown: handleChipKeyDown,
      });

      const remove = screen.getByTestId('remove');
      await user.click(remove);
      expect(handleChipClick).toHaveBeenCalledTimes(1);

      remove.focus();
      await user.keyboard('{Enter}');
      expect(handleChipKeyDown).toHaveBeenCalled();
    });

    it.each([{ disabled: true }, { readOnly: true }])(
      'ignores click and keyboard activation on a non-native button: %o',
      (rootProps) => {
        const handleValueChange = vi.fn();
        render(ChipRemoveHost, {
          mode: 'single-chip',
          defaultValue: ['apple'],
          nonNative: true,
          onValueChange: handleValueChange,
          ...rootProps,
        });

        const remove = screen.getByTestId('remove');
        remove.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        remove.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
        );

        expect(handleValueChange).not.toHaveBeenCalled();
      },
    );

    it('removes a chip with Space but ignores unrelated keys', () => {
      const handleValueChange = vi.fn();
      render(ChipRemoveHost, { onValueChange: handleValueChange });

      const remove = screen.getByTestId('remove-apple');
      remove.focus();
      fireEvent.keyDown(remove, { key: 'ArrowDown' });
      expect(handleValueChange).not.toHaveBeenCalled();

      fireEvent.keyDown(remove, { key: ' ' });
      expect(handleValueChange).toHaveBeenCalledWith(['banana'], expect.anything());
    });

    it('keeps a different active item highlighted when removing a chip', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'highlight-other' });

      await user.hover(screen.getByRole('option', { name: 'apple option' }));
      fireEvent.click(screen.getByTestId('remove-banana'));

      expect(screen.getByRole('option', { name: 'apple option' })).toHaveAttribute(
        'data-highlighted',
      );
    });

    it('removes a filtered-out chip without clearing the visible highlight', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'highlight-filtered-out' });

      await user.hover(screen.getByRole('option', { name: 'banana option' }));
      fireEvent.click(screen.getByTestId('remove-apple'));

      expect(screen.getByRole('option', { name: 'banana option' })).toHaveAttribute(
        'data-highlighted',
      );
    });

    it('records pointer-origin removal when clearing the highlighted item', async () => {
      const user = userEvent.setup();
      render(ChipRemoveHost, { mode: 'pointer-clear-highlight' });

      fireEvent.pointerMove(screen.getByRole('option', { name: 'apple option' }));
      await user.click(screen.getByTestId('remove'));

      expect(screen.getByRole('option', { name: 'apple option' })).not.toHaveAttribute(
        'data-highlighted',
      );
    });

    it('should handle keyboard activation', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipRemoveHost, { onValueChange: handleValueChange });

      const remove = screen.getByTestId('remove-apple');
      remove.focus();
      await user.keyboard('{Enter}');

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['banana']);
    });

    it('should have proper tab index', () => {
      render(ChipRemoveHost, { mode: 'single-chip' });
      expect(screen.getByTestId('remove')).toHaveAttribute('tabindex', '-1');
    });
  });
});
