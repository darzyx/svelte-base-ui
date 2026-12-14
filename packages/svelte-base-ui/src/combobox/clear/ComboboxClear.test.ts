import { expect, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ClearHost from './__fixtures__/ClearHost.svelte';

describe('<Combobox.Clear />', () => {
  describeConformance(Combobox.Clear, () => ({
    refInstanceof: window.HTMLButtonElement,
    isButtonLike: true,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-value' },
  }));

  it('renders in single mode when a value is selected', () => {
    render(ClearHost, { defaultValue: 'a' });
    expect(screen.getByTestId('clear')).not.toBe(null);
  });

  it('does not render without a value by default', () => {
    render(ClearHost);
    expect(screen.queryByTestId('clear')).toBe(null);
  });

  it('renders and clears the typed value in no-selection mode', async () => {
    const user = userEvent.setup();
    render(ClearHost, { mode: 'autocomplete' });

    const input = screen.getByRole('combobox') as HTMLInputElement;
    expect(input.value).toBe('apple');

    await user.click(screen.getByTestId('clear'));

    expect(input.value).toBe('');
    expect(input).toHaveFocus();
  });

  it('renders and clears chips in multiple mode', async () => {
    const user = userEvent.setup();
    render(ClearHost, { mode: 'multiple' });

    expect(screen.getByText('apple')).not.toBe(null);

    await user.click(screen.getByTestId('clear'));

    expect(screen.queryByText('apple')).toBe(null);
  });

  it('click clears selected value and focuses input', async () => {
    const user = userEvent.setup();
    render(ClearHost, { defaultValue: 'a' });

    const input = screen.getByRole('combobox');
    await user.click(screen.getByTestId('clear'));

    expect(screen.queryByTestId('clear')).toBe(null);
    expect(document.activeElement).toBe(input);
  });

  it('clears after pointer interaction marks keyboard navigation inactive', async () => {
    const user = userEvent.setup();
    render(ClearHost, { defaultValue: 'a' });

    fireEvent.pointerMove(screen.getByTestId('input'));
    await user.click(screen.getByTestId('clear'));

    expect(screen.queryByTestId('clear')).toBe(null);
  });

  it('does not dismiss the popup on click (outsidePress is blocked)', async () => {
    const user = userEvent.setup();
    render(ClearHost, { defaultOpen: true, defaultValue: 'a' });

    expect(screen.getByRole('listbox')).not.toBe(null);
    await user.click(screen.getByTestId('clear'));
    expect(screen.getByRole('listbox')).not.toBe(null);
  });

  it('does not dismiss a popup input when the clear button is rendered outside it', async () => {
    const user = userEvent.setup();
    render(ClearHost, { mode: 'outside-popup-input' });

    await user.click(screen.getByRole('combobox'));
    await waitFor(() => expect(screen.getByTestId('input')).toHaveFocus());

    await user.click(screen.getByTestId('clear'));

    expect(screen.getByRole('dialog')).not.toBe(null);
    expect(screen.getByTestId('input')).toHaveFocus();
    expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'false');
  });

  it('is disabled when root disabled and does nothing on click', () => {
    render(ClearHost, { defaultValue: 'a', disabled: true });

    const clear = screen.getByTestId('clear');
    expect(clear).toHaveAttribute('disabled');

    fireEvent.click(clear);
    expect(screen.getByTestId('clear')).not.toBe(null);
  });

  it('when root is readOnly it does nothing on click', () => {
    render(ClearHost, { defaultValue: 'a', readOnly: true });

    const clear = screen.getByTestId('clear');
    fireEvent.click(clear);
    expect(screen.getByTestId('clear')).not.toBe(null);
  });

  it('clears selection without closing and restores popup input focus', async () => {
    const user = userEvent.setup();
    render(ClearHost, { mode: 'inside-popup-keep-mounted' });

    await user.click(screen.getByTestId('trigger'));

    const clear = await screen.findByTestId('clear');
    await waitFor(() => {
      expect(screen.getByTestId('positioner')).toHaveAttribute('data-open', '');
    });
    expect(clear).toHaveClass('visible');
    expect(clear).toHaveAttribute('data-visible', '');

    await user.click(clear);

    await waitFor(() => {
      expect(clear).toHaveClass('hidden');
    });
    expect(clear).not.toHaveAttribute('data-visible');
    expect(screen.getByRole('dialog')).not.toBe(null);
    expect(screen.getByTestId('input')).toHaveFocus();
    expect(screen.getByTestId('trigger')).toHaveTextContent('None');
    expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'false');
  });
});
