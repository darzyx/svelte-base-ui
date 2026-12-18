import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describeConformance } from '../../test/describeConformance.js';
import { ListboxPreview as Listbox } from '../index.js';
import ListboxItemWrapper from '../__fixtures__/ListboxItemWrapper.svelte';
import ListboxItemIndicatorHost from '../__fixtures__/ListboxItemIndicatorHost.svelte';

describe('<Listbox.ItemIndicator />', () => {
  describeConformance(Listbox.ItemIndicator, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: ListboxItemWrapper,
    componentProps: { keepMounted: true },
  }));

  it('renders only in the selected item', () => {
    render(ListboxItemIndicatorHost);

    expect(screen.getByTestId('indicator-a')).toHaveAttribute('data-selected');
    expect(screen.queryByTestId('indicator-b')).toBe(null);
  });

  it('moves to the item that becomes selected', async () => {
    render(ListboxItemIndicatorHost);

    await fireEvent.click(screen.getByRole('option', { name: 'b' }));

    expect(screen.queryByTestId('indicator-a')).toBe(null);
    expect(screen.getByTestId('indicator-b')).toHaveAttribute('data-selected');
  });

  describe('prop: keepMounted', () => {
    it('keeps the indicator of unselected items in the DOM', () => {
      render(ListboxItemIndicatorHost, { keepMounted: true });

      expect(screen.getByTestId('indicator-a')).toHaveAttribute('data-selected');
      expect(screen.getByTestId('indicator-b')).not.toHaveAttribute('data-selected');
    });
  });
});
