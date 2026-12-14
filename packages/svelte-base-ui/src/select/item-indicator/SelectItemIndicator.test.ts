import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Select } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import SelectConformanceWrapper from '../__fixtures__/SelectConformanceWrapper.svelte';
import SelectSmallPartsHost from '../__fixtures__/SelectSmallPartsHost.svelte';

afterEach(() => {
  cleanup();
});

describe('<Select.ItemIndicator />', () => {
  describeConformance(Select.ItemIndicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: SelectConformanceWrapper,
    wrapperProps: { mode: 'item' },
    componentProps: { keepMounted: true },
  }));

  it('settles out of its transition state after the item is deselected', async () => {
    const user = userEvent.setup();
    render(SelectSmallPartsHost, { mode: 'indicator-multiple-deselect' });

    const indicator = screen.getByTestId('indicator');
    expect(indicator).toHaveAttribute('data-selected');

    await user.click(screen.getByRole('option', { name: 'a' }));

    await waitFor(() => {
      expect(indicator).not.toHaveAttribute('data-selected');
    });

    await waitFor(() => {
      expect(indicator).not.toHaveAttribute('data-ending-style');
    });
  });

  it('mounts only while selected when keepMounted is false', async () => {
    const { rerender } = render(SelectSmallPartsHost, {
      mode: 'indicator-controlled',
      indicatorValue: 'b',
      keepMounted: false,
    });

    expect(screen.queryByTestId('indicator')).toBe(null);

    await rerender({
      mode: 'indicator-controlled',
      indicatorValue: 'a',
      keepMounted: false,
    });

    const indicator = screen.getByTestId('indicator');
    expect(indicator).toHaveAttribute('data-selected');
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(indicator).not.toHaveAttribute('selected');

    await rerender({
      mode: 'indicator-controlled',
      indicatorValue: 'b',
      keepMounted: false,
    });

    expect(screen.queryByTestId('indicator')).toBe(null);

    await rerender({
      mode: 'indicator-controlled',
      indicatorValue: 'a',
      keepMounted: false,
    });

    expect(screen.getByTestId('indicator')).toHaveAttribute('data-selected');
  });

  it('preserves the kept-mounted element across selection changes', async () => {
    const { rerender } = render(SelectSmallPartsHost, {
      mode: 'indicator-controlled',
      indicatorValue: 'b',
      keepMounted: true,
    });
    const indicator = screen.getByTestId('indicator');

    expect(indicator).not.toHaveAttribute('data-selected');

    await rerender({
      mode: 'indicator-controlled',
      indicatorValue: 'a',
      keepMounted: true,
    });

    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).toHaveAttribute('data-selected');

    await rerender({
      mode: 'indicator-controlled',
      indicatorValue: 'b',
      keepMounted: true,
    });

    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).not.toHaveAttribute('data-selected');
    await waitFor(() => {
      expect(indicator).not.toHaveAttribute('data-ending-style');
    });

    await rerender({
      mode: 'indicator-controlled',
      indicatorValue: 'a',
      keepMounted: true,
    });

    expect(screen.getByTestId('indicator')).toBe(indicator);
    expect(indicator).toHaveAttribute('data-selected');
  });
});
