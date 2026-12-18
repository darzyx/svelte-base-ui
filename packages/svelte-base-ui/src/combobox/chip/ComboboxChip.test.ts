import { expect, vi, describe, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ChipHost from './__fixtures__/ChipHost.svelte';

describe('<Combobox.Chip />', () => {
  describeConformance(Combobox.Chip, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-chips' },
  }));

  describe('prop: disabled', () => {
    it('should render aria-disabled attribute when disabled', () => {
      render(ChipHost, { disabled: true, chips: ['apple'], withInput: false });
      expect(screen.getByTestId('chip')).toHaveAttribute('aria-disabled', 'true');
    });

    it('should prevent keyboard navigation when disabled', async () => {
      const user = userEvent.setup();
      render(ChipHost, { disabled: true });

      const chipApple = screen.getByTestId('chip-apple');
      chipApple.focus();

      await user.keyboard('{ArrowRight}');
      // Disabled chip has no tabindex, so focus cannot move to banana
      expect(screen.getByTestId('chip-banana')).not.toHaveFocus();
    });

    it('should prevent deletion when disabled', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipHost, { disabled: true, onValueChange: handleValueChange });

      const chipApple = screen.getByTestId('chip-apple');
      chipApple.focus();

      await user.keyboard('{Backspace}');
      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('chip-apple')).not.toBe(null);
    });

    it('should prevent mouse interactions when disabled', async () => {
      const user = userEvent.setup();
      render(ChipHost, { disabled: true, chips: ['apple'] });

      await user.click(screen.getByTestId('chip'));
      expect(screen.getByTestId('input')).not.toHaveFocus();
    });

    it('should prevent focus when disabled', async () => {
      const user = userEvent.setup();
      render(ChipHost, { disabled: true, chips: ['apple'], withInput: false });

      const chip = screen.getByTestId('chip');
      await user.click(chip);
      expect(chip).not.toHaveFocus();
    });
  });

  describe('prop: readOnly', () => {
    it('sets data-readonly without aria-readonly when readOnly', () => {
      render(ChipHost, { readOnly: true, chips: ['apple'], withInput: false });
      const chip = screen.getByTestId('chip');
      expect(chip).toHaveAttribute('data-readonly');
      expect(chip).not.toHaveAttribute('aria-readonly');
    });

    it('should prevent deletion when readOnly', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipHost, { readOnly: true, onValueChange: handleValueChange });

      const chipApple = screen.getByTestId('chip-apple');
      chipApple.focus();

      await user.keyboard('{Backspace}');
      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId('chip-apple')).not.toBe(null);
    });

    it('should prevent navigation when readOnly and also prevent deletion', async () => {
      const user = userEvent.setup();
      render(ChipHost, { readOnly: true });

      const chipApple = screen.getByTestId('chip-apple');
      chipApple.focus();

      await user.keyboard('{ArrowRight}');
      expect(chipApple).toHaveFocus();

      await user.keyboard('{Delete}');
      expect(screen.getByTestId('chip-banana')).not.toBe(null);
    });

    it('moves focus to the input when a chip is pressed while readOnly', async () => {
      const user = userEvent.setup();
      render(ChipHost, {
        readOnly: true,
        chips: ['apple'],
        defaultValue: ['apple'],
        inputInsideChips: true,
      });

      await user.click(screen.getByTestId('chip'));
      expect(screen.getByTestId('input')).toHaveFocus();
    });
  });

  describe('interaction behavior', () => {
    it('does not dismiss the popup when clicking a chip (outsidePress is blocked)', async () => {
      const user = userEvent.setup();
      render(ChipHost, { defaultOpen: true, withPortal: true });

      expect(screen.getByRole('listbox')).not.toBe(null);
      await user.click(screen.getByTestId('chip-apple'));
      expect(screen.getByRole('listbox')).not.toBe(null);
    });

    it('closes the popup when a chip receives focus', async () => {
      const user = userEvent.setup();
      render(ChipHost, { defaultOpen: true, withPortal: true });

      const input = screen.getByTestId('input');
      expect(screen.getByRole('listbox')).not.toBe(null);

      await user.click(input);
      screen.getByTestId('chip-apple').focus();

      await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
    });

    it('should handle keyboard navigation when enabled', async () => {
      const user = userEvent.setup();
      render(ChipHost, {
        defaultValue: ['apple', 'banana', 'cherry'],
        chips: ['apple', 'banana', 'cherry'],
      });

      const chipApple = screen.getByTestId('chip-apple');
      const chipBanana = screen.getByTestId('chip-banana');
      const chipCherry = screen.getByTestId('chip-cherry');
      const input = screen.getByTestId('input');

      chipApple.focus();

      await user.keyboard('{ArrowRight}');
      expect(chipBanana).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(chipCherry).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(input).toHaveFocus();

      chipApple.focus();
      await user.keyboard('{ArrowLeft}');
      expect(input).toHaveFocus();
    });

    it('returns focus to the input for activation, vertical navigation, and text entry', async () => {
      const user = userEvent.setup();
      render(ChipHost, {
        defaultValue: ['apple'],
        chips: ['apple'],
        withPortal: true,
      });

      const chip = screen.getByTestId('chip');
      const input = screen.getByTestId('input');

      chip.focus();
      await user.keyboard('{Enter}');
      expect(input).toHaveFocus();

      chip.focus();
      await user.keyboard(' ');
      expect(input).toHaveFocus();

      chip.focus();
      await user.keyboard('{ArrowDown}');
      expect(input).toHaveFocus();
      expect(screen.getByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      chip.focus();
      await user.keyboard('{ArrowUp}');
      expect(input).toHaveFocus();
      expect(screen.getByRole('listbox')).not.toBe(null);

      await user.keyboard('{Escape}');
      chip.focus();
      await user.keyboard('a');
      expect(input).toHaveFocus();
    });

    it.each(['ArrowDown', 'ArrowUp'])(
      'focuses a conditional input when reopening from a chip with %s',
      async (key) => {
        const user = userEvent.setup();
        render(ChipHost, { mode: 'conditional-input' });
        const chip = screen.getByTestId('chip');

        await user.click(screen.getByRole('combobox'));
        await user.keyboard('{ArrowLeft}');

        await waitFor(() => expect(screen.queryByRole('combobox')).toBe(null));
        expect(chip).toHaveFocus();

        await user.keyboard(`{${key}}`);

        expect(screen.getByRole('combobox')).toHaveFocus();
      },
    );

    it('leaves focus on a chip for modified printable keys', async () => {
      const user = userEvent.setup();
      render(ChipHost, { defaultValue: ['apple'], chips: ['apple'] });

      const chip = screen.getByTestId('chip');
      chip.focus();

      await user.keyboard('{Control>}a{/Control}');
      expect(chip).toHaveFocus();

      await user.keyboard('{Meta>}a{/Meta}');
      expect(chip).toHaveFocus();

      await user.keyboard('{Alt>}a{/Alt}');
      expect(chip).toHaveFocus();
    });

    it('handles Delete as a chip removal key', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipHost, { onValueChange: handleValueChange });

      screen.getByTestId('chip-apple').focus();
      await user.keyboard('{Delete}');

      expect(handleValueChange).toHaveBeenCalledWith(['banana'], expect.anything());
    });

    it('focuses the next chip after removing a chip rendered from the value', async () => {
      const user = userEvent.setup();
      render(ChipHost, { mode: 'from-value', defaultValue: ['apple', 'banana', 'cherry'] });

      screen.getByTestId('chip-banana').focus();
      await user.keyboard('{Delete}');

      expect(screen.getByTestId('chip-cherry')).toHaveFocus();
    });

    it('mirrors chip keyboard navigation in RTL mode', async () => {
      const user = userEvent.setup();
      render(ChipHost, { mode: 'rtl' });

      const chipApple = screen.getByTestId('chip-apple');
      const chipBanana = screen.getByTestId('chip-banana');
      const input = screen.getByTestId('input') as HTMLInputElement;

      input.focus();
      input.setSelectionRange(0, 0);

      await user.keyboard('{ArrowRight}');
      expect(chipBanana).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(chipApple).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(input).toHaveFocus();

      chipApple.focus();
      await user.keyboard('{ArrowLeft}');
      expect(chipBanana).toHaveFocus();

      await user.keyboard('{ArrowLeft}');
      expect(input).toHaveFocus();
    });

    it('should navigate through only rendered chips', async () => {
      const user = userEvent.setup();
      render(ChipHost, {
        mode: 'from-value',
        defaultValue: ['apple', 'banana', 'cherry'],
        sliceCount: 2,
      });

      const chipBanana = screen.getByTestId('chip-banana');
      const input = screen.getByTestId('input') as HTMLInputElement;

      input.focus();
      input.setSelectionRange(0, 0);

      await user.keyboard('{ArrowLeft}');
      expect(chipBanana).toHaveFocus();

      await user.keyboard('{ArrowRight}');
      expect(input).toHaveFocus();

      chipBanana.focus();
      await user.keyboard('{ArrowRight}');
      expect(input).toHaveFocus();
    });

    it('should handle deletion when enabled', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ChipHost, { onValueChange: handleValueChange });

      screen.getByTestId('chip-apple').focus();
      await user.keyboard('{Backspace}');

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0]![0]).toEqual(['banana']);
    });

    it('should focus input on mouse down when enabled', async () => {
      const user = userEvent.setup();
      render(ChipHost, { chips: ['apple'], defaultValue: ['apple'] });

      await user.click(screen.getByTestId('chip'));
      expect(screen.getByTestId('input')).toHaveFocus();
    });
  });
});
