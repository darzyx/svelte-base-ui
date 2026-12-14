import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ChipsHost from './__fixtures__/ChipsHost.svelte';

describe('<Combobox.Chips />', () => {
  describeConformance(Combobox.Chips, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('does not set role="toolbar" when there are no chips', () => {
    render(ChipsHost, { mode: 'empty' });
    expect(screen.getByTestId('chips')).not.toHaveAttribute('role');
  });

  it('sets role="toolbar" when there is at least one chip', () => {
    render(ChipsHost, { mode: 'one-chip' });
    expect(screen.getByTestId('chips')).toHaveAttribute('role', 'toolbar');
  });

  it('focuses the input when clicking anywhere in the Chips area', () => {
    render(ChipsHost, { mode: 'one-chip' });

    const chips = screen.getByTestId('chips');
    const chip = screen.getByTestId('chip');
    const input = screen.getByTestId('input');

    expect(document.activeElement).not.toBe(input);

    fireEvent.mouseDown(chips);
    expect(input).toHaveFocus();

    input.blur();
    expect(document.activeElement).not.toBe(input);
    fireEvent.mouseDown(chip);
    expect(input).toHaveFocus();
  });

  it('lets onmousedown prevent the built-in focus and open behavior', () => {
    const handleMouseDown = vi.fn((event: any) => {
      event.preventBaseUIHandler();
    });

    render(ChipsHost, { mode: 'with-portal', onChipsMouseDown: handleMouseDown });

    fireEvent.mouseDown(screen.getByTestId('chips'));

    expect(handleMouseDown).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('input')).not.toHaveFocus();
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('lets nested chip onmousedown prevent the built-in focus and open behavior', () => {
    const handleMouseDown = vi.fn((event: any) => {
      event.preventBaseUIHandler();
    });

    render(ChipsHost, { mode: 'with-portal', onChipMouseDown: handleMouseDown });

    fireEvent.mouseDown(screen.getByTestId('chip'));

    expect(handleMouseDown).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('input')).not.toHaveFocus();
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('lets nested chip oncontextmenu call preventBaseUIHandler', () => {
    const handleContextMenu = vi.fn((event: any) => {
      event.preventBaseUIHandler();
    });

    render(ChipsHost, { mode: 'with-portal', onChipContextMenu: handleContextMenu });

    expect(() => fireEvent.contextMenu(screen.getByTestId('chip'))).not.toThrow();
    expect(handleContextMenu).toHaveBeenCalledTimes(1);
  });

  it('does not treat chip remove presses as chips-area presses', () => {
    render(ChipsHost, { mode: 'chip-remove' });

    fireEvent.mouseDown(screen.getByTestId('remove'));
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('does not focus or open when disabled by Field.Root', () => {
    render(ChipsHost, { mode: 'field-disabled' });

    fireEvent.mouseDown(screen.getByTestId('chips'));

    expect(screen.getByTestId('input')).not.toHaveFocus();
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('focuses the input and opens when readOnly', () => {
    render(ChipsHost, { mode: 'with-portal', readOnly: true });

    fireEvent.mouseDown(screen.getByTestId('chips'));

    expect(screen.getByTestId('input')).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBe(null);
  });

  it('opens and focuses an input rendered inside the popup when the chips area is pressed', async () => {
    const user = userEvent.setup();
    render(ChipsHost, { mode: 'popup-input' });

    await user.click(screen.getByTestId('chips'));

    expect(await screen.findByRole('dialog')).not.toBe(null);
    await waitFor(() => expect(screen.getByTestId('input')).toHaveFocus());
  });

  it('clears the highlighted chip when the popup opens', async () => {
    const user = userEvent.setup();
    render(ChipsHost, { mode: 'clear-highlight-on-open' });

    const input = screen.getByTestId('input') as HTMLInputElement;
    input.focus();
    input.setSelectionRange(0, 0);
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByTestId('chip')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).not.toBe(null);

    input.focus();
    input.setSelectionRange(0, 0);
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByTestId('chip')).toHaveFocus();
  });
});
