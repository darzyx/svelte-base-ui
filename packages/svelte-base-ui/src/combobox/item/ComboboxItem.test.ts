import { expect, vi, describe, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';
import ItemHost from './__fixtures__/ItemHost.svelte';

describe('<Combobox.Item />', () => {
  describeConformance(Combobox.Item, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root' },
    componentProps: { value: 'a' },
  }));

  it('selects item and closes in single mode', async () => {
    render(ItemHost, { defaultOpen: true });

    const input = screen.getByTestId('input');
    fireEvent.click(screen.getByRole('option', { name: 'two' }));
    await Promise.resolve();

    expect(input).toHaveValue('two');
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  describe('prop: onclick', () => {
    it('calls onclick when clicked with a pointer', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(ItemHost, {
        mode: 'items-click',
        items: ['apple', 'banana'],
        onItemClick: handleClick,
      });

      await user.click(screen.getByTestId('input'));
      await user.click(screen.getByRole('option', { name: 'banana' }));

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('calls onclick when selected with Enter key (via root interaction)', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(ItemHost, { mode: 'items-click', items: ['one', 'two'], onItemClick: handleClick });

      await user.click(screen.getByTestId('input'));
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('does not select the item when onclick prevents Base UI handler', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn((event: any) => event.preventBaseUIHandler());
      render(ItemHost, { mode: 'prevent-click', onItemClick: handleClick });

      await user.click(screen.getByRole('option', { name: 'one' }));
      await Promise.resolve();

      expect(handleClick).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('input')).toHaveValue('');
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });
  });

  it('does not select disabled item', async () => {
    render(ItemHost, { mode: 'disabled-item' });

    fireEvent.click(screen.getByRole('option', { name: 'two' }));
    await Promise.resolve();

    expect(screen.getByTestId('input')).toHaveValue('');
  });

  it('inherits the disabled state from the root', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(ItemHost, { mode: 'root-disabled', onItemClick: handleClick });

    const item = screen.getByRole('option', { name: 'one' });
    expect(item).toHaveAttribute('data-disabled');

    await user.click(item);
    await Promise.resolve();

    expect(handleClick).not.toHaveBeenCalled();
    expect(screen.getByTestId('input')).toHaveValue('');
  });

  it('Enter selects highlighted item', async () => {
    const user = userEvent.setup();
    render(ItemHost);

    const input = screen.getByTestId('input');
    await user.click(input);
    await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');

    await waitFor(() => expect(input).toHaveValue('one'));
    expect(screen.queryByRole('listbox')).toBe(null);
  });

  it('prevents default on mousedown so pointer selection does not steal input focus', () => {
    render(ItemHost, { defaultOpen: true });

    const option = screen.getByRole('option', { name: 'two' });
    const mouseDown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    option.dispatchEvent(mouseDown);

    expect(mouseDown.defaultPrevented).toBe(true);
  });

  it('multiple mode toggles selection and stays open', async () => {
    const user = userEvent.setup();
    render(ItemHost, { multiple: true });

    await user.click(screen.getByTestId('input'));
    await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

    const one = screen.getByRole('option', { name: 'one' });
    await user.click(one);
    expect(one).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('listbox')).not.toBe(null);

    await user.click(one);
    expect(one).not.toHaveAttribute('aria-selected', 'true');
  });

  it('reflects selected value with aria-selected when reopening', async () => {
    const user = userEvent.setup();
    render(ItemHost, { defaultValue: 'two' });

    await user.click(screen.getByTestId('input'));
    await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'two' })).toHaveAttribute('aria-selected', 'true'),
    );
  });

  describe('link handling', () => {
    it('clicking a link inside an item does not select or close (anchor with href)', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'link', href: '/somewhere' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      await user.click(screen.getByTestId('link-item'));

      await waitFor(() => expect(input.value).toBe(''));
      expect(screen.queryByRole('listbox')).not.toBe(null);
    });

    it('clicking a hash link inside an item does not select and closes popup (anchor with #hash)', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'link', href: '#section' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      await user.click(screen.getByTestId('link-item'));

      await waitFor(() => expect(input.value).toBe(''));
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('clicking an anchor without href behaves like normal item (selects and closes)', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'link' });

      const input = screen.getByRole('combobox') as HTMLInputElement;
      await user.click(screen.getByTestId('link-item'));

      await waitFor(() => expect(input.value).toBe('one'));
      expect(screen.queryByRole('listbox')).toBe(null);
    });
  });

  describe('virtualized without explicit index', () => {
    it('selects the highlighted filtered item with the keyboard after filtering', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'virtualized' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.type(input, 'f');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'one' })).toBe(null));
      expect(screen.getByRole('option', { name: 'four' })).not.toBe(null);

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      await waitFor(() => expect(input).toHaveValue('four'));
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('selects the clicked filtered item after filtering', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'virtualized' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.type(input, 'f');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'one' })).toBe(null));

      await user.click(screen.getByRole('option', { name: 'five' }));

      await waitFor(() => expect(input).toHaveValue('five'));
      expect(screen.queryByRole('listbox')).toBe(null);
    });

    it('registers a rendered window at its filtered indexes', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'virtualized-windowed' });

      await user.click(screen.getByTestId('input'));
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      fireEvent.click(screen.getByTestId('refresh-list-ref'));

      expect(screen.getByTestId('refresh-list-ref')).toHaveTextContent('||three|four');
    });

    it('does not register an item missing from the filtered values', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'virtualized-missing' });

      const input = screen.getByTestId('input');
      const item = screen.getByRole('option', { name: 'missing value' });

      await user.hover(item);

      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(item).not.toHaveAttribute('data-highlighted');
      expect(item).not.toHaveAttribute('id');
    });
  });

  describe('virtualized with explicit index', () => {
    it('selects the highlighted filtered item with the keyboard after filtering', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'virtualized-explicit' });

      const input = screen.getByTestId('input');
      await user.click(input);
      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      await user.type(input, 't');
      await waitFor(() => expect(screen.queryByRole('option', { name: 'one' })).toBe(null));

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      await waitFor(() => expect(input).toHaveValue('two'));
      expect(screen.queryByRole('listbox')).toBe(null);
    });
  });

  describe('item stability on keystroke', () => {
    it('preserves mounted item DOM nodes when filtering keeps the same membership', async () => {
      render(ItemHost, { mode: 'keystroke-stability' });

      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
      const before = screen.getAllByRole('option');
      expect(before).toHaveLength(3);

      fireEvent.input(screen.getByTestId('input'), { target: { value: 'a' } });

      await waitFor(() => expect(screen.getByTestId('input')).toHaveValue('a'));
      const after = screen.getAllByRole('option');
      expect(after).toHaveLength(3);
      expect(after[0]).toBe(before[0]);
      expect(after[1]).toBe(before[1]);
      expect(after[2]).toBe(before[2]);
    });
  });

  describe('prop: index', () => {
    it('updates the highlight on hover in a non-virtualized list', async () => {
      const user = userEvent.setup();
      render(ItemHost, { mode: 'non-virtualized-indexed' });

      await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

      const banana = screen.getByRole('option', { name: 'banana' });
      await user.hover(banana);
      await waitFor(() => {
        expect(banana).toHaveAttribute('data-highlighted');
      });

      const cherry = screen.getByRole('option', { name: 'cherry' });
      await user.hover(cherry);
      await waitFor(() => {
        expect(cherry).toHaveAttribute('data-highlighted');
      });
      expect(banana).not.toHaveAttribute('data-highlighted');
    });

    it('does not assign an id to an explicitly unregistered item', () => {
      render(ItemHost, { mode: 'orphan' });
      expect(screen.getByRole('option', { name: 'orphan' })).not.toHaveAttribute('id');
    });
  });
});
