import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ItemIndicatorHost from './__fixtures__/ItemIndicatorHost.svelte';

describe('<Combobox.ItemIndicator />', () => {
  describeConformance(Combobox.ItemIndicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-item' },
    componentProps: { keepMounted: true },
  }));

  it('updates a mounted indicator when its item becomes unselected', async () => {
    const user = userEvent.setup();
    render(ItemIndicatorHost, { mode: 'uncontrolled-click' });

    expect(screen.getByTestId('apple-indicator')).toHaveAttribute('data-selected');

    await user.click(screen.getByRole('option', { name: 'banana' }));

    expect(screen.getByTestId('apple-indicator')).not.toHaveAttribute('data-selected');
  });

  it('mounts only while selected when keepMounted is false', async () => {
    const { rerender } = render(ItemIndicatorHost, { value: 'b' });

    expect(screen.queryByTestId('indicator')).toBe(null);

    await rerender({ value: 'a' });

    const indicator = screen.getByTestId('indicator');
    expect(indicator).toHaveAttribute('data-selected');
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(indicator).not.toHaveAttribute('selected');

    await rerender({ value: 'b' });

    expect(screen.queryByTestId('indicator')).toBe(null);

    await rerender({ value: 'a' });

    expect(screen.getByTestId('indicator')).toHaveAttribute('data-selected');
  });

  it('preserves the kept-mounted element across selection changes', async () => {
    const { rerender } = render(ItemIndicatorHost, { value: 'b', keepMounted: true });
    const indicator = screen.getByTestId('indicator');

    expect(indicator).not.toHaveAttribute('data-selected');

    await rerender({ value: 'a', keepMounted: true });

    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).toHaveAttribute('data-selected');

    await rerender({ value: 'b', keepMounted: true });

    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).not.toHaveAttribute('data-selected');
    await waitFor(() => {
      expect(indicator).not.toHaveAttribute('data-ending-style');
    });

    await rerender({ value: 'a', keepMounted: true });

    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).toHaveAttribute('data-selected');
  });
});
