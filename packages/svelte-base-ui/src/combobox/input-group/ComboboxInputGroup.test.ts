import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import InputGroupHost from './__fixtures__/InputGroupHost.svelte';

describe('<Combobox.InputGroup />', () => {
  describeConformance(Combobox.InputGroup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('should not dismiss the popup when clicking inside the input group', async () => {
    const user = userEvent.setup();
    render(InputGroupHost, { mode: 'padding' });

    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('listbox')).not.toBe(null);

    await user.click(screen.getByTestId('pad'));
    expect(screen.queryByRole('listbox')).not.toBe(null);
  });

  it('focuses the input and opens when clicking input-group padding around chips', () => {
    render(InputGroupHost, { mode: 'chips' });

    const group = screen.getByTestId('group');
    const input = screen.getByTestId('input');

    fireEvent.mouseDown(group);

    expect(input).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBe(null);
  });

  it('does not handle chip presses a second time when chips are nested inside the input group', () => {
    const onOpenChange = vi.fn();
    render(InputGroupHost, { mode: 'chips', onOpenChange });

    fireEvent.mouseDown(screen.getByTestId('chip'));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('focuses the input without opening when openOnInputClick is false', () => {
    render(InputGroupHost, { mode: 'chips', openOnInputClick: false });

    fireEvent.mouseDown(screen.getByTestId('group'));

    expect(screen.getByTestId('input')).toHaveFocus();
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('does not focus or open when disabled by Field.Root', () => {
    render(InputGroupHost, { mode: 'field-disabled' });

    fireEvent.mouseDown(screen.getByTestId('group'));

    expect(screen.getByTestId('input')).not.toHaveFocus();
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('focuses the input and opens when readOnly', () => {
    render(InputGroupHost, { mode: 'chips', readOnly: true });

    fireEvent.mouseDown(screen.getByTestId('group'));

    expect(screen.getByTestId('input')).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBe(null);
  });

  it('has role prop', () => {
    render(InputGroupHost, { mode: 'role' });
    expect(screen.queryByRole('group')).not.toBe(null);
  });
});
