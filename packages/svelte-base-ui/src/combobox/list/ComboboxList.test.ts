import { expect, vi, describe, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ListHost from './__fixtures__/ListHost.svelte';

describe('<Combobox.List />', () => {
  describeConformance(Combobox.List, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
  }));

  it('sets role=listbox and aria-multiselectable in multiple mode', () => {
    render(ListHost, { multiple: true });
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  });

  it('sets aria-readonly on the listbox when the root is readOnly', () => {
    render(ListHost, { readOnly: true });
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
  });

  it('does not set aria-readonly on the grid when the root is readOnly', () => {
    render(ListHost, { mode: 'grid', readOnly: true });
    expect(screen.getByRole('grid')).not.toHaveAttribute('aria-readonly');
    expect(screen.getByTestId('input')).toHaveAttribute('aria-readonly', 'true');
  });

  it('does not set aria-readonly on the listbox by default', () => {
    render(ListHost);
    expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-readonly');
  });

  it('sets aria-readonly on the Autocomplete listbox when the root is readOnly', () => {
    render(ListHost, { mode: 'autocomplete', readOnly: true });
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
  });

  it('does not prevent Enter when no item is highlighted', () => {
    render(ListHost);

    const list = screen.getByRole('listbox');
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    list.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('selects the highlighted item with Enter', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(ListHost, { onValueChange });

    await user.click(screen.getByRole('combobox'));
    await user.keyboard('{ArrowDown}');

    const list = screen.getByRole('listbox');
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    list.dispatchEvent(event);

    expect(onValueChange).toHaveBeenCalledWith('a', expect.anything());
  });

  it.each([{ disabled: true }, { readOnly: true }])(
    'ignores Enter when interaction is disabled: %o',
    (rootProps) => {
      const onValueChange = vi.fn();
      render(ListHost, { onValueChange, ...rootProps });

      const list = screen.getByRole('listbox');
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      list.dispatchEvent(event);

      expect(onValueChange).not.toHaveBeenCalled();
    },
  );
});
