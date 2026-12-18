import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import type { BaseUIEvent } from '../../types/index.js';
import { ListboxStore } from '../store.svelte.js';
import type { ListboxRootChangeEventDetails } from '../types.js';
import ListboxRootHost from '../__fixtures__/ListboxRootHost.svelte';
import ListboxSvelteHost from '../__fixtures__/ListboxSvelteHost.svelte';

interface TestItemDef {
  key?: any;
  value: any;
  text?: string;
  label?: string;
  disabled?: boolean;
  indicator?: string;
  onclick?: (event: BaseUIEvent<MouseEvent>) => void;
  onkeydown?: (event: BaseUIEvent<KeyboardEvent>) => void;
}

// The shortcuts differ on macOS, which `ListboxItem.mac.test.ts` covers.
vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );
  return { platform: { ...actual.platform, os: { ...actual.platform.os, mac: false } } };
});

function simpleItems(names: string[], keyPrefix = ''): TestItemDef[] {
  return names.map((name) => ({ key: keyPrefix + name, value: name, text: name }));
}

const flushMicrotasks = () => Promise.resolve();

describe('<Listbox.Root />', () => {
  const multipleModes = [
    { name: 'multiple', multiple: true as const },
    { name: 'opt-in', multiple: 'opt-in' as const },
  ] as const;
  const selectionModes = [{ name: 'single', multiple: false as const }, ...multipleModes] as const;

  it('stores a function item value without invoking it on selection', async () => {
    const user = userEvent.setup();
    const value = vi.fn();
    render(ListboxRootHost, {
      items: [{ key: 'fn', value, text: 'Apple' }],
    });
    const item = screen.getByRole('option');
    expect(item).not.toHaveAttribute('data-selected');
    await user.click(item);
    expect(value).not.toHaveBeenCalled();
    expect(item).toHaveAttribute('data-selected');
  });

  it('keeps a function value when switching to single selection', async () => {
    const value = vi.fn();
    const items = [{ key: 'fn', value, text: 'Apple' }];
    const { rerender } = render(ListboxRootHost, {
      multiple: true,
      defaultValue: [value],
      items,
    });
    expect(screen.getByRole('option')).toHaveAttribute('data-selected');
    await rerender({ multiple: false, defaultValue: [value], items });
    expect(value).not.toHaveBeenCalled();
    expect(screen.getByRole('option')).toHaveAttribute('data-selected');
  });

  it('recomputes the tab stop once for a batch of disabled changes and skips label changes', async () => {
    const user = userEvent.setup();
    const makeItems = (disabled: boolean, label: string): TestItemDef[] =>
      ['a', 'b', 'c'].map((v) => ({
        key: v,
        value: v,
        text: v,
        label: label + v,
        disabled: disabled && v !== 'c',
      }));

    const { rerender } = render(ListboxRootHost, {
      items: makeItems(false, 'fruit'),
    });
    const [first, second, last] = screen.getAllByRole('option');
    expect(first.tabIndex).toBe(0);
    const getTabStop = vi.spyOn(ListboxStore.prototype, 'getTabStopIndex');
    await rerender({ items: makeItems(true, 'fruit') });
    expect(last.tabIndex).toBe(0);
    expect(getTabStop).toHaveBeenCalledTimes(1);
    getTabStop.mockClear();
    await rerender({ items: makeItems(true, 'new') });
    expect(getTabStop).not.toHaveBeenCalled();
    getTabStop.mockRestore();

    flushSync(() => last.focus());
    await user.keyboard('newb');
    expect(second).toHaveFocus();
  });

  describe('prop: defaultValue', () => {
    it('should select the item by default', () => {
      render(ListboxRootHost, {
        defaultValue: 'b',
        items: simpleItems(['a', 'b']),
      });

      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'a' })).not.toHaveAttribute('data-selected');
    });
  });

  describe('prop: value (controlled)', () => {
    it('updates the selection when the value changes externally', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, {
        useControlledState: true,
        initialControlledValue: 'a',
        switchButtonValue: 'b',
        items: simpleItems(['a', 'b']),
      });

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-selected');

      await user.click(screen.getByRole('button', { name: 'switch' }));

      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-selected', '');
      expect(screen.getByRole('option', { name: 'a' })).not.toHaveAttribute('data-selected');
    });

    it('keeps the selection when the value is not updated', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        lockedValue: true,
        value: 'a',
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      await user.click(screen.getByRole('option', { name: 'b' }));

      expect(handleValueChange).toHaveBeenCalledWith('b', expect.anything());
      expect(
        screen.getAllByRole('option', { selected: true }).map((option) => option.textContent),
      ).toEqual(['a']);
    });

    it('selects only the clicked item in single selection, even with Shift or Ctrl held', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, {
        useControlledState: true,
        initialControlledValue: 'a',
        items: simpleItems(['a', 'b', 'c']),
      });
      const selected = () =>
        screen.getAllByRole('option', { selected: true }).map((option) => option.textContent);

      expect(selected()).toEqual(['a']);

      await user.click(screen.getByRole('option', { name: 'b' }));
      expect(selected()).toEqual(['b']);

      await user.keyboard('{Shift>}');
      await user.click(screen.getByRole('option', { name: 'c' }));
      await user.keyboard('{/Shift}');
      expect(selected()).toEqual(['c']);

      await user.keyboard('{Control>}');
      await user.click(screen.getByRole('option', { name: 'a' }));
      await user.keyboard('{/Control}');
      expect(selected()).toEqual(['a']);
    });
  });

  describe('Svelte 5 bind:value and $state proxy safety', () => {
    it('supports two-way bind:value in single and multiple modes and respects cancel()', async () => {
      const user = userEvent.setup();
      const r1 = render(ListboxSvelteHost, { mode: 'bindSingle', cancelChange: false });
      expect(screen.getByTestId('bound-value')).toHaveTextContent('a');
      await user.click(screen.getByRole('option', { name: 'b' }));
      expect(screen.getByTestId('bound-value')).toHaveTextContent('b');
      r1.unmount();

      const r2 = render(ListboxSvelteHost, { mode: 'bindSingle', cancelChange: true });
      await user.click(screen.getByRole('option', { name: 'b' }));
      expect(screen.getByTestId('bound-value')).toHaveTextContent('a');
      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'true');
      r2.unmount();

      const r3 = render(ListboxSvelteHost, { mode: 'bindMultiple', cancelChange: false });
      expect(screen.getByTestId('bound-value')).toHaveTextContent('a');
      await user.click(screen.getByRole('option', { name: 'c' }));
      expect(screen.getByTestId('bound-value')).toHaveTextContent('a,c');
      await user.click(screen.getByRole('option', { name: 'a' }));
      expect(screen.getByTestId('bound-value')).toHaveTextContent('c');
      r3.unmount();
    });

    it('matches raw object items against $state-proxied bound values in single and multiple modes', async () => {
      const user = userEvent.setup();
      const r1 = render(ListboxSvelteHost, { mode: 'proxyObjectSingle' });
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute(
        'aria-selected',
        'false',
      );

      await user.click(screen.getByRole('option', { name: 'Banana' }));
      expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(screen.getByTestId('bound-value')).toHaveTextContent('Banana');
      r1.unmount();

      const r2 = render(ListboxSvelteHost, { mode: 'proxyObjectMultiple' });
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      await user.click(screen.getByRole('option', { name: 'Cherry' }));
      expect(screen.getByTestId('bound-value')).toHaveTextContent('Apple,Cherry');

      // Deselecting Apple (raw object matching $state proxy in array) works cleanly
      await user.click(screen.getByRole('option', { name: 'Apple' }));
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(screen.getByTestId('bound-value')).toHaveTextContent('Cherry');
      r2.unmount();
    });
  });

  describe('prop: onValueChange', () => {
    it('is not called when the selected item is pressed again in single selection', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        defaultValue: 'a',
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      await user.click(screen.getByRole('option', { name: 'b' }));
      expect(handleValueChange).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole('option', { name: 'b' }));

      expect(handleValueChange).toHaveBeenCalledTimes(1);
    });

    it('is called with the clicked value and the item-press reason', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      await user.click(screen.getByRole('option', { name: 'b' }));

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toBe('b');
      expect(handleValueChange.mock.calls[0][1].reason).toBe('item-press');
    });

    it.each([
      { outcome: 'keeps', condition: 'canceled', cancel: true, selected: 'a' },
      { outcome: 'moves', condition: 'not canceled', cancel: false, selected: 'b' },
    ])('$outcome the selection when the change is $condition', async ({ cancel, selected }) => {
      const user = userEvent.setup();
      render(ListboxRootHost, {
        defaultValue: 'a',
        items: simpleItems(['a', 'b']),
        onValueChange: (_: any, eventDetails: ListboxRootChangeEventDetails) => {
          if (cancel) {
            eventDetails.cancel();
          }
        },
      });

      await user.click(screen.getByRole('option', { name: 'b' }));

      expect(
        screen.getAllByRole('option', { selected: true }).map((option) => option.textContent),
      ).toEqual([selected]);
    });

    it.each([
      {
        name: 'an arrow key with activateOnFocus',
        multiple: 'opt-in' as const,
        focus: 'a',
        key: { key: 'ArrowDown' },
      },
      {
        name: 'Shift+ArrowDown',
        multiple: true as const,
        focus: 'c',
        key: { key: 'ArrowDown', shiftKey: true },
      },
      {
        name: 'Ctrl+Shift+End',
        multiple: true as const,
        focus: 'd',
        key: { key: 'End', ctrlKey: true, shiftKey: true },
      },
    ])(
      'keeps the range anchor where it was when the change from $name is canceled',
      async ({ multiple, focus, key }) => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn(
          (_value: string[], eventDetails: ListboxRootChangeEventDetails) => {
            if (eventDetails.reason !== 'item-press') {
              eventDetails.cancel();
            }
          },
        );
        render(ListboxRootHost, {
          activateOnFocus: true,
          multiple,
          onValueChange: handleValueChange,
          items: simpleItems(['a', 'b', 'c', 'd', 'e']),
        });

        const option = (name: string) => screen.getByRole('option', { name });
        const selected = () =>
          screen.getAllByRole('option', { selected: true }).map((item) => item.textContent);

        await user.click(option('a'));
        flushSync(() => option(focus).focus());
        await fireEvent.keyDown(option(focus), key);
        await flushMicrotasks();

        expect(handleValueChange).toHaveBeenCalledTimes(2);
        expect(selected()).toEqual(['a']);

        await user.keyboard('{Shift>}');
        await user.click(option('b'));
        await user.keyboard('{/Shift}');

        expect(selected()).toEqual(['a', 'b']);
      },
    );

    it('is not called when Ctrl+A selects a fully selected list held in a different order', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['b', 'a'],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      flushSync(() => screen.getByRole('option', { name: 'a' }).focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'a', ctrlKey: true });

      expect(handleValueChange).not.toHaveBeenCalled();
    });

    it('Shift+Click extends from the last applied press after a canceled one', async () => {
      const handleValueChange = vi.fn(
        (value: string[], eventDetails: ListboxRootChangeEventDetails) => {
          if (value.includes('e')) {
            eventDetails.cancel();
          }
        },
      );

      render(ListboxRootHost, {
        multiple: true,
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b', 'c', 'd', 'e']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      await fireEvent.click(option('b'));
      await fireEvent.click(option('e'));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b', 'e']);
      expect(option('e')).toHaveAttribute('aria-selected', 'false');

      await fireEvent.click(option('c'), { shiftKey: true });

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b', 'c']);
    });
  });

  describe('prop: onItemHighlighted', () => {
    it('is called when the highlighted position gets another item', async () => {
      const handleItemHighlighted = vi.fn();
      const makeByIndex = (names: string[]): TestItemDef[] =>
        names.map((name, index) => ({ key: index, value: name, text: name }));

      const { rerender } = render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        items: makeByIndex(['a', 'b']),
      });
      flushSync(() => screen.getByRole('option', { name: 'a' }).focus());
      expect(handleItemHighlighted.mock.lastCall?.[0]).toBe('a');
      handleItemHighlighted.mockClear();

      await rerender({
        onItemHighlighted: handleItemHighlighted,
        items: makeByIndex(['x', 'b']),
      });

      expect(handleItemHighlighted.mock.calls.map((call) => [call[0], call[1].index])).toEqual([
        ['x', 0],
      ]);
    });

    const fruitItems: TestItemDef[] = [
      { value: 'apple', text: 'Apple' },
      { value: 'banana', text: 'Banana' },
      { value: 'cherry', text: 'Cherry' },
    ];

    it('reports keyboard navigation with the keyboard reason', async () => {
      const handleItemHighlighted = vi.fn();
      render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        items: fruitItems,
      });

      const list = screen.getByRole('listbox');
      flushSync(() => list.focus());
      handleItemHighlighted.mockClear();

      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'End' });
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute('data-highlighted');
      expect(handleItemHighlighted).toHaveBeenCalledTimes(1);
      const [itemValue, eventDetails] = handleItemHighlighted.mock.calls[0];
      expect(itemValue).toBe('cherry');
      expect(eventDetails.reason).toBe('keyboard');
      expect(eventDetails.index).toBe(2);
      expect(eventDetails.event.type).toBe('keydown');
    });

    it('reports focus leaving the list as an unhighlight', () => {
      const handleItemHighlighted = vi.fn();
      render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        outsideButton: true,
        items: [
          { value: 'apple', text: 'Apple' },
          { value: 'banana', text: 'Banana' },
        ],
      });

      flushSync(() => screen.getByRole('option', { name: 'Banana' }).focus());
      handleItemHighlighted.mockClear();

      flushSync(() => screen.getByRole('button', { name: 'Outside' }).focus());

      expect(handleItemHighlighted).toHaveBeenCalledTimes(1);
      const [itemValue, eventDetails] = handleItemHighlighted.mock.calls[0];
      expect(itemValue).toBe(undefined);
      expect(eventDetails.reason).toBe('none');
      expect(eventDetails.index).toBe(-1);
    });

    it('reports focus without navigation with the none reason', () => {
      const handleItemHighlighted = vi.fn();
      render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        items: fruitItems,
      });

      flushSync(() => screen.getByRole('option', { name: 'Cherry' }).focus());

      expect(handleItemHighlighted).toHaveBeenCalledTimes(1);
      expect(handleItemHighlighted.mock.calls[0][0]).toBe('cherry');
      expect(handleItemHighlighted.mock.calls[0][1].reason).toBe('none');
    });

    it('reports an item that a layout effect focuses on mount', () => {
      const handleItemHighlighted = vi.fn();
      render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        focusFirstOnMount: true,
        items: [
          { value: 'apple', text: 'Apple' },
          { value: 'banana', text: 'Banana' },
        ],
      });

      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
      expect(handleItemHighlighted.mock.calls.map((call) => [call[0], call[1].index])).toEqual([
        ['apple', 0],
      ]);
    });

    it('reports the item that takes the place of a removed highlighted item', async () => {
      const handleItemHighlighted = vi.fn();
      const { rerender } = render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        items: simpleItems(['a', 'b', 'c']),
      });
      flushSync(() => screen.getByRole('option', { name: 'b' }).focus());
      expect(handleItemHighlighted.mock.lastCall?.[0]).toBe('b');
      handleItemHighlighted.mockClear();

      await rerender({
        onItemHighlighted: handleItemHighlighted,
        items: simpleItems(['a', 'c']),
      });

      expect(handleItemHighlighted.mock.calls.map((call) => [call[0], call[1].index])).toEqual([
        ['c', 1],
      ]);
    });

    it('does not report the highlighted item again when the callback is added later', async () => {
      const handleItemHighlighted = vi.fn();
      const { rerender } = render(ListboxRootHost, {
        items: simpleItems(['a', 'b']),
      });
      flushSync(() => screen.getByRole('option', { name: 'a' }).focus());

      await rerender({
        onItemHighlighted: handleItemHighlighted,
        items: simpleItems(['a', 'b']),
      });
      expect(handleItemHighlighted).not.toHaveBeenCalled();

      await fireEvent.keyDown(screen.getByRole('option', { name: 'a' }), { key: 'ArrowDown' });
      expect(handleItemHighlighted.mock.calls.map((call) => call[0])).toEqual(['b']);
    });

    it('reports the new value when the value of the highlighted item changes', async () => {
      const handleItemHighlighted = vi.fn();
      const { rerender } = render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        items: [
          { key: 'first', value: 'a', text: 'a' },
          { key: 'second', value: 'b', text: 'second' },
        ],
      });
      flushSync(() => screen.getByRole('option', { name: 'second' }).focus());
      expect(handleItemHighlighted.mock.lastCall?.[0]).toBe('b');

      await rerender({
        onItemHighlighted: handleItemHighlighted,
        items: [
          { key: 'first', value: 'a', text: 'a' },
          { key: 'second', value: 'c', text: 'second' },
        ],
      });

      expect(handleItemHighlighted.mock.lastCall?.[0]).toBe('c');
    });

    it('reports only the new highlighted position after the items are reordered', async () => {
      const handleItemHighlighted = vi.fn();
      const { rerender } = render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        items: simpleItems(['a', 'b', 'c']),
      });
      flushSync(() => screen.getByRole('option', { name: 'b' }).focus());
      expect(handleItemHighlighted.mock.lastCall).toEqual([
        'b',
        expect.objectContaining({ index: 1 }),
      ]);
      handleItemHighlighted.mockClear();

      await rerender({
        onItemHighlighted: handleItemHighlighted,
        items: simpleItems(['c', 'a', 'b']),
      });

      expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();
      expect(handleItemHighlighted.mock.calls.map((call) => [call[0], call[1].index])).toEqual([
        ['b', 2],
      ]);
    });

    it.each([
      { name: 'first', focused: 'a', index: 0 },
      { name: 'last', focused: 'b', index: 1 },
    ])(
      'reports an unhighlight once when every item is removed with focus on the $name one',
      async ({ focused, index }) => {
        const handleItemHighlighted = vi.fn();
        const { rerender } = render(ListboxRootHost, {
          onItemHighlighted: handleItemHighlighted,
          items: simpleItems(['a', 'b']),
        });
        flushSync(() => screen.getByRole('option', { name: focused }).focus());
        expect(handleItemHighlighted.mock.lastCall?.[1].index).toBe(index);
        handleItemHighlighted.mockClear();

        await rerender({
          onItemHighlighted: handleItemHighlighted,
          items: [],
        });

        expect(handleItemHighlighted.mock.calls.map((call) => [call[0], call[1].index])).toEqual([
          [undefined, -1],
        ]);
      },
    );
  });

  describe('highlight', () => {
    it('does not highlight an item on hover while focus is outside the list', async () => {
      const handleItemHighlighted = vi.fn();
      render(ListboxRootHost, {
        onItemHighlighted: handleItemHighlighted,
        outsideButton: true,
      });
      const outside = screen.getByRole('button');
      const item = screen.getByRole('option', { name: 'b' });
      flushSync(() => outside.focus());

      await fireEvent.mouseMove(item, { movementX: 1 });

      expect(outside).toHaveFocus();
      expect(item).not.toHaveAttribute('data-highlighted');
      expect(handleItemHighlighted).not.toHaveBeenCalled();
    });

    it.each(selectionModes)(
      'continues keyboard navigation from the focused item after hover in $name mode',
      async ({ multiple }) => {
        const user = userEvent.setup();
        const handleItemHighlighted = vi.fn();
        render(ListboxRootHost, {
          multiple,
          activateOnFocus: true,
          onItemHighlighted: handleItemHighlighted,
          outsideButton: true,
        });
        const [itemA, itemB, itemC] = screen.getAllByRole('option');
        await user.click(itemA);
        expect(itemA).toHaveFocus();
        expect(itemA).toHaveAttribute('data-highlighted');
        expect(itemA).toHaveAttribute('data-selected');
        handleItemHighlighted.mockClear();

        await fireEvent.mouseMove(itemC, { movementX: 1 });
        expect(itemA).toHaveFocus();
        expect(itemA).toHaveAttribute('data-highlighted');
        expect(itemC).not.toHaveAttribute('data-highlighted');

        await fireEvent.mouseLeave(screen.getByRole('listbox'));
        expect(itemA).toHaveAttribute('data-highlighted');
        expect(handleItemHighlighted).not.toHaveBeenCalled();

        await user.keyboard('{ArrowDown}');
        expect(itemB).toHaveFocus();
        expect(screen.getAllByRole('option', { selected: true })).toEqual([itemB]);
      },
    );

    it('extends the selection from the focused item while another item is hovered', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, { multiple: true, outsideButton: true });
      const [itemA, itemB, itemC] = screen.getAllByRole('option');
      await user.click(itemA);
      expect(screen.getAllByRole('option', { selected: true })).toEqual([itemA]);

      await fireEvent.mouseMove(itemC, { movementX: 1 });
      await user.keyboard('{Shift>}{ArrowDown}{/Shift}');

      expect(itemB).toHaveFocus();
      expect(screen.getAllByRole('option', { selected: true })).toEqual([itemA, itemB]);
    });

    it('removes the highlight when focus leaves the list and restores it when focus returns', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, { defaultValue: 'b', outsideButton: true });
      const itemB = screen.getByRole('option', { name: 'b' });

      flushSync(() => itemB.focus());
      expect(itemB).toHaveAttribute('data-highlighted');

      await user.keyboard('{Tab}');
      expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
      expect(itemB).not.toHaveAttribute('data-highlighted');
      expect(itemB).toHaveAttribute('tabindex', '0');

      await user.keyboard('{Shift>}{Tab}{/Shift}');
      expect(itemB).toHaveFocus();
      expect(itemB).toHaveAttribute('data-highlighted');
    });

    it('keeps the highlight on the focused item when the items are reordered', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        items: simpleItems(['a', 'b', 'c']),
      });
      const itemA = screen.getByRole('option', { name: 'a' });

      flushSync(() => itemA.focus());
      expect(itemA).toHaveAttribute('data-highlighted');

      await rerender({ items: simpleItems(['b', 'a', 'c']) });

      expect(itemA).toHaveFocus();
      expect(itemA).toHaveAttribute('data-highlighted');
      expect(screen.getByRole('option', { name: 'b' })).not.toHaveAttribute('data-highlighted');

      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('option', { name: 'c' })).toHaveFocus();
    });
  });

  describe('tab stop', () => {
    it.each([
      { name: 'the selected item', defaultValue: 'c', expected: 'c' },
      { name: 'the first item when nothing is selected', defaultValue: undefined, expected: 'a' },
    ])('focuses $name when tabbing into the list', async ({ defaultValue, expected }) => {
      const user = userEvent.setup();
      render(ListboxRootHost, { defaultValue, beforeButton: true });
      flushSync(() => screen.getByRole('button', { name: 'Before' }).focus());

      await user.keyboard('{Tab}');

      expect(screen.getByRole('option', { name: expected })).toHaveFocus();
    });

    it('leaves the list with Shift+Tab from an item', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, { beforeButton: true });
      const itemB = screen.getByRole('option', { name: 'b' });
      flushSync(() => itemB.focus());

      await user.keyboard('{Shift>}{Tab}{/Shift}');

      expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
    });

    it('moves the tab stop to the selected item when the items load', async () => {
      const { rerender } = render(ListboxRootHost, {
        defaultValue: 'c',
        items: [],
      });

      await rerender({ defaultValue: 'c', items: simpleItems(['a', 'b', 'c']) });

      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('tabindex', '0');
    });

    it('keeps the tab stop on the selected item when an item is added before it', async () => {
      const { rerender } = render(ListboxRootHost, {
        defaultValue: 'c',
        items: simpleItems(['b', 'c']),
      });
      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('tabindex', '0');

      await rerender({ defaultValue: 'c', items: simpleItems(['a', 'b', 'c']) });

      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('tabindex', '0');
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('tabindex', '-1');
    });

    it('moves the tab stop to a newly selected item while the list does not have focus', async () => {
      const { rerender } = render(ListboxRootHost, {
        value: 'a',
        items: simpleItems(['a', 'b']),
      });
      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('tabindex', '0');

      await rerender({ value: 'b', items: simpleItems(['a', 'b']) });

      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('tabindex', '0');
      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('tabindex', '-1');
    });

    it.each([
      { name: 'the selected item', props: { defaultValue: 'a' }, expected: 'a' },
      { name: 'the first item when nothing is selected', props: {}, expected: 'a' },
      {
        name: 'the first selected item with multiple selection',
        props: { multiple: true as const, defaultValue: ['d', 'b'] },
        expected: 'b',
      },
    ])('returns focus to $name when tabbing back in', async ({ props, expected }) => {
      const user = userEvent.setup();
      render(ListboxRootHost, {
        ...props,
        outsideButton: true,
        items: simpleItems(['a', 'b', 'c', 'd']),
      });
      const itemC = screen.getByRole('option', { name: 'c' });

      flushSync(() => itemC.focus());
      expect(itemC).toHaveAttribute('tabindex', '0');

      await user.keyboard('{Tab}');
      expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();

      await user.keyboard('{Shift>}{Tab}{/Shift}');
      expect(screen.getByRole('option', { name: expected })).toHaveFocus();
    });

    it('moves to the first item when the value of the selected item changes', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        defaultValue: 'b',
        beforeButton: true,
        items: [
          { key: 'a', value: 'a', text: 'a' },
          { key: 'second', value: 'b', text: 'b' },
        ],
      });
      expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('tabindex', '0');

      await rerender({
        defaultValue: 'b',
        beforeButton: true,
        items: [
          { key: 'a', value: 'a', text: 'a' },
          { key: 'second', value: 'c', text: 'c' },
        ],
      });
      flushSync(() => screen.getByRole('button', { name: 'Before' }).focus());
      await user.keyboard('{Tab}');

      expect(screen.getByRole('option', { name: 'a' })).toHaveFocus();
    });

    describe('disabled items', () => {
      const disabledData: TestItemDef[] = [
        { key: 'a', value: 'a', text: 'a', disabled: true },
        { key: 'b', value: 'b', text: 'b', disabled: true },
        { key: 'c', value: 'c', text: 'c', disabled: false },
        { key: 'd', value: 'd', text: 'd', disabled: false },
      ];

      it('focuses the first item that is not disabled when nothing is selected', async () => {
        const user = userEvent.setup();
        render(ListboxRootHost, { beforeButton: true, items: disabledData });
        flushSync(() => screen.getByRole('button', { name: 'Before' }).focus());

        await user.keyboard('{Tab}');

        expect(screen.getByRole('option', { name: 'c' })).toHaveFocus();
      });

      it('focuses a selected item that is disabled', async () => {
        const user = userEvent.setup();
        render(ListboxRootHost, { defaultValue: 'b', beforeButton: true, items: disabledData });
        flushSync(() => screen.getByRole('button', { name: 'Before' }).focus());

        await user.keyboard('{Tab}');

        expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();
      });

      it('returns focus to the first item that is not disabled when tabbing back in', async () => {
        const user = userEvent.setup();
        render(ListboxRootHost, { beforeButton: true, items: disabledData });
        const itemD = screen.getByRole('option', { name: 'd' });
        flushSync(() => itemD.focus());
        expect(itemD).toHaveAttribute('tabindex', '0');

        await user.keyboard('{Shift>}{Tab}{/Shift}');
        expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();

        await user.keyboard('{Tab}');
        expect(screen.getByRole('option', { name: 'c' })).toHaveFocus();
      });

      it('moves the tab stop when the item holding it becomes disabled', async () => {
        const makeItems = (disabled: boolean): TestItemDef[] => [
          { key: 'a', value: 'a', text: 'a', disabled },
          { key: 'b', value: 'b', text: 'b' },
        ];
        const { rerender } = render(ListboxRootHost, { items: makeItems(false) });
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('tabindex', '0');

        await rerender({ items: makeItems(true) });

        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('tabindex', '0');
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('tabindex', '-1');

        await rerender({ items: makeItems(false) });

        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('tabindex', '0');
      });

      it('moves the tab stop to the first item that stops being disabled when all were', async () => {
        const makeItems = (disabled: boolean): TestItemDef[] => [
          { key: 'a', value: 'a', text: 'a', disabled: true },
          { key: 'b', value: 'b', text: 'b', disabled },
        ];
        const { rerender } = render(ListboxRootHost, { items: makeItems(true) });
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('tabindex', '0');

        await rerender({ items: makeItems(false) });

        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('tabindex', '0');
      });
    });
  });

  describe('multiple selection', () => {
    it.each([
      {
        name: 'replaces the selection in opt-in mode',
        multiple: 'opt-in' as const,
        expected: [['c']],
      },
      {
        name: 'toggles the item in multiple mode',
        multiple: true as const,
        expected: [
          ['a', 'b', 'c'],
          ['a', 'b'],
        ],
      },
    ])('tapping an item twice $name', async ({ multiple, expected }) => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple,
        defaultValue: ['a', 'b'],
        onValueChange: handleValueChange,
      });

      const [a, b, c] = screen.getAllByRole('option');
      const selected = () => screen.getAllByRole('option', { selected: true });
      expect(selected()).toEqual([a, b]);

      await user.pointer({ target: c, keys: '[TouchA]' });
      expect(selected()).toEqual(multiple === true ? [a, b, c] : [c]);

      await user.pointer({ target: c, keys: '[TouchA]' });
      expect(selected()).toEqual(multiple === true ? [a, b] : [c]);
      expect(handleValueChange.mock.calls.map(([value]) => value)).toEqual(expected);
    });

    it('should toggle items on click', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
      });

      expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-selected', '');

      await fireEvent.click(screen.getByRole('option', { name: 'b' }));
      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'b']);

      await fireEvent.click(screen.getByRole('option', { name: 'a' }));
      expect(handleValueChange).toHaveBeenCalledTimes(2);
      expect(handleValueChange.mock.calls[1][0]).toEqual(['b']);
    });

    it.each(multipleModes)(
      'Shift+Click keeps the range on a repeat and resizes it from the original anchor in $name mode',
      async ({ multiple }) => {
        const user = userEvent.setup();
        render(ListboxRootHost, {
          multiple,
          defaultValue: ['a', 'd'],
          items: simpleItems(['a', 'b', 'c', 'd', 'e']),
        });

        const [outside, anchor, near, preselected, far] = screen.getAllByRole('option');
        const selected = () => screen.getAllByRole('option', { selected: true });
        expect(selected()).toEqual([outside, preselected]);
        if (multiple === 'opt-in') {
          await user.keyboard('{Meta>}');
        }
        await user.click(anchor);
        if (multiple === 'opt-in') {
          await user.keyboard('{/Meta}');
        }
        expect(selected()).toEqual([outside, anchor, preselected]);
        await user.keyboard('{Shift>}');
        await user.click(far);
        expect(selected()).toEqual([outside, anchor, near, preselected, far]);
        await user.click(far);
        expect(selected()).toEqual([outside, anchor, near, preselected, far]);
        await user.click(near);
        expect(selected()).toEqual([outside, anchor, near]);
        await user.click(preselected);
        await user.keyboard('{/Shift}');
        expect(selected()).toEqual([outside, anchor, near, preselected]);
      },
    );

    it.each(multipleModes)(
      'Shift+Click does nothing when the initial range is fully selected in $name mode',
      async ({ multiple }) => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          defaultValue: ['a', 'b', 'c'],
          onValueChange: handleValueChange,
        });

        const [a, b, c] = screen.getAllByRole('option');
        expect(screen.getAllByRole('option', { selected: true })).toEqual([a, b, c]);
        await user.keyboard('{Shift>}');
        await user.click(c);
        await user.click(b);
        await user.keyboard('{/Shift}');

        expect(handleValueChange).not.toHaveBeenCalled();
        expect(screen.getAllByRole('option', { selected: true })).toEqual([a, b, c]);
      },
    );

    it('Shift+Click reverses a range without changing unrelated selections', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: [],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b', 'c', 'd', 'e']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      await user.click(option('a'));
      await user.click(option('e'));
      await user.click(option('c'));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'e', 'c']);

      await user.keyboard('{Shift>}');
      await user.click(option('d'));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'e', 'c', 'd']);

      await user.click(option('a'));
      await user.keyboard('{/Shift}');
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'e', 'c', 'b']);
    });

    it('Ctrl+Shift+Click only adds to the selection, even on a fully selected range', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, { multiple: true, defaultValue: ['a'] });

      const [a, b, c] = screen.getAllByRole('option');
      await user.click(b);
      expect(c).toHaveAttribute('aria-selected', 'false');
      await user.keyboard('{Control>}{Shift>}');
      await user.click(c);
      expect(screen.getAllByRole('option', { selected: true })).toEqual([a, b, c]);
      await user.click(c);
      await user.keyboard('{/Shift}{/Control}');
      expect(screen.getAllByRole('option', { selected: true })).toEqual([a, b, c]);
    });
  });

  describe('prop: multiple', () => {
    describe('when it changes with an uncontrolled value', () => {
      it('keeps the selected item selected when set to true', async () => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        const { rerender } = render(ListboxRootHost, {
          multiple: false,
          defaultValue: 'a',
          onValueChange: handleValueChange,
        });
        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'true');

        await rerender({
          multiple: true,
          defaultValue: 'a',
          onValueChange: handleValueChange,
        });

        expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'true');

        await user.click(screen.getByRole('option', { name: 'b' }));
        expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'b']);
      });

      it('keeps the selection empty without logging an error when set to true', async () => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { rerender } = render(ListboxRootHost, {
          multiple: false,
          onValueChange: handleValueChange,
        });

        await rerender({ multiple: true, onValueChange: handleValueChange });
        const errors = consoleErrorSpy.mock.calls.length;
        consoleErrorSpy.mockRestore();

        expect(errors).toBe(0);

        await user.click(screen.getByRole('option', { name: 'b' }));
        expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b']);
      });

      it('keeps the first selected item selected when set to false', async () => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        const { rerender } = render(ListboxRootHost, {
          multiple: true,
          defaultValue: ['b', 'c'],
          onValueChange: handleValueChange,
        });
        expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('aria-selected', 'true');

        await rerender({
          multiple: false,
          defaultValue: ['b', 'c'],
          onValueChange: handleValueChange,
        });

        expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('aria-selected', 'false');

        await user.click(screen.getByRole('option', { name: 'a' }));
        expect(handleValueChange.mock.lastCall?.[0]).toBe('a');
      });
    });
  });

  describe('prop: multiple="opt-in"', () => {
    it('should replace the selection on plain click', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        defaultValue: ['a', 'b'],
        onValueChange: handleValueChange,
      });

      await fireEvent.click(screen.getByRole('option', { name: 'c' }));

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['c']);
    });

    it('should toggle items on Ctrl/Cmd+Click', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        defaultValue: ['a', 'b'],
        onValueChange: handleValueChange,
      });

      const itemC = screen.getByRole('option', { name: 'c' });

      await fireEvent.click(itemC, { ctrlKey: true });
      await fireEvent.click(itemC, { metaKey: true });

      expect(handleValueChange).toHaveBeenCalledTimes(2);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'b', 'c']);
      expect(handleValueChange.mock.calls[1][0]).toEqual(['a', 'b']);
    });

    it('moves the selection and the range anchor with focus on plain arrow keys', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        activateOnFocus: true,
        defaultValue: ['a', 'b'],
        onValueChange: handleValueChange,
      });

      const itemB = screen.getByRole('option', { name: 'b' });
      await user.click(itemB);
      expect(itemB).toHaveAttribute('data-highlighted');

      await fireEvent.keyDown(itemB, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-highlighted');
      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['b'], ['c']]);

      await user.keyboard('{Shift>}');
      await user.click(screen.getByRole('option', { name: 'a' }));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['c', 'a', 'b']);
      await user.click(screen.getByRole('option', { name: 'c' }));
      await user.keyboard('{/Shift}');

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['c']);
    });

    it.each([
      { name: 'Ctrl', modifier: { ctrlKey: true } },
      { name: 'Cmd', modifier: { metaKey: true } },
    ])('moves focus without changing the selection on $name+arrow keys', async ({ modifier }) => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        activateOnFocus: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
      });

      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      expect(itemA).toHaveAttribute('data-highlighted');

      await fireEvent.keyDown(itemA, { key: 'ArrowDown', ...modifier });
      await flushMicrotasks();

      const itemB = screen.getByRole('option', { name: 'b' });
      expect(itemB).toHaveAttribute('data-highlighted');
      expect(handleValueChange).not.toHaveBeenCalled();

      await fireEvent.keyDown(itemB, { key: ' ', ctrlKey: true });
      await fireEvent.keyUp(itemB, { key: ' ', ctrlKey: true });
      await flushMicrotasks();

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'b']);
    });

    it('uses the disabled item that cleared the selection as the next range anchor', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        activateOnFocus: true,
        defaultValue: ['e'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c' },
          { value: 'd', text: 'd' },
          { value: 'e', text: 'e' },
        ],
      });

      const option = (name: string) => screen.getByRole('option', { name });
      flushSync(() => option('a').focus());
      expect(option('e')).toHaveAttribute('aria-selected', 'true');
      await fireEvent.keyDown(option('a'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(option('b')).toHaveFocus();
      expect(screen.queryAllByRole('option', { selected: true })).toEqual([]);

      await fireEvent.click(option('d'), { shiftKey: true });
      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([[], ['c', 'd']]);

      flushSync(() => option('b').focus());
      await fireEvent.keyDown(option('b'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['c']);
    });

    it('keeps a selected disabled item selected when the selection moves with focus', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        activateOnFocus: true,
        defaultValue: ['a', 'b', 'c'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c' },
        ],
      });

      flushSync(() => screen.getByRole('option', { name: 'a' }).focus());
      await fireEvent.keyDown(screen.getByRole('option', { name: 'a' }), { key: 'End' });
      await flushMicrotasks();

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['c', 'b']]);
    });

    it('Ctrl+Shift+Click adds a range without moving its anchor in opt-in mode', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b', 'c', 'd', 'e', 'f']),
      });

      await fireEvent.click(screen.getByRole('option', { name: 'c' }), { ctrlKey: true });
      await fireEvent.click(screen.getByRole('option', { name: 'e' }), {
        ctrlKey: true,
        shiftKey: true,
      });

      expect(handleValueChange).toHaveBeenCalledTimes(2);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'c']);
      expect(handleValueChange.mock.calls[1][0]).toEqual(['a', 'c', 'd', 'e']);

      await fireEvent.click(screen.getByRole('option', { name: 'f' }), { shiftKey: true });
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'c', 'd', 'e', 'f']);
      await fireEvent.click(screen.getByRole('option', { name: 'd' }), { shiftKey: true });
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'c', 'd']);
    });

    it('moves focus without the selection when the change is canceled during opt-in navigation', async () => {
      const handleValueChange = vi.fn(
        (_value: string[], eventDetails: ListboxRootChangeEventDetails) => {
          eventDetails.cancel();
        },
      );

      render(ListboxRootHost, {
        multiple: 'opt-in',
        activateOnFocus: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      flushSync(() => option('a').focus());
      await fireEvent.keyDown(option('a'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(option('b')).toHaveFocus();
      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['b']]);
      expect(option('a')).toHaveAttribute('aria-selected', 'true');
      expect(option('b')).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('prop: activateOnFocus', () => {
    it.each(selectionModes)(
      'clears the $name selection once when navigating across disabled items',
      async ({ multiple }) => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          activateOnFocus: true,
          defaultValue: multiple ? ['a', 'd'] : 'a',
          onValueChange: handleValueChange,
          items: [
            { value: 'a', text: 'Apple' },
            { value: 'b', text: 'Banana', disabled: true },
            { value: 'c', text: 'Cherry', disabled: true },
            { value: 'd', text: 'Date' },
          ],
        });

        const [apple, banana, cherry, date] = screen.getAllByRole('option');
        const selected = () => screen.queryAllByRole('option', { selected: true });
        flushSync(() => apple.focus());
        expect(selected()).toEqual(multiple ? [apple, date] : [apple]);

        await user.keyboard('b');
        expect(banana).toHaveFocus();
        expect(selected()).toEqual([]);
        expect(handleValueChange).toHaveBeenCalledWith(
          multiple ? [] : null,
          expect.objectContaining({ reason: 'list-navigation' }),
        );

        await user.keyboard('{ArrowDown}');
        expect(cherry).toHaveFocus();
        expect(selected()).toEqual([]);
        expect(handleValueChange).toHaveBeenCalledTimes(1);

        await user.keyboard('{ArrowDown}');
        expect(date).toHaveFocus();
        expect(selected()).toEqual([date]);
      },
    );

    it('updates keyboard navigation without resetting the selection', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['a', 'c'],
        activateOnFocus: false,
      });

      const [a, b, c] = screen.getAllByRole('option');
      const selected = () => screen.getAllByRole('option', { selected: true });
      flushSync(() => a.focus());
      await user.keyboard('{ArrowDown}');
      expect(b).toHaveFocus();
      expect(selected()).toEqual([a, c]);

      await rerender({ multiple: true, defaultValue: ['a', 'c'], activateOnFocus: true });
      expect(selected()).toEqual([a, c]);
      await user.keyboard('{Control>}{ArrowUp}{/Control}');
      expect(a).toHaveFocus();
      expect(selected()).toEqual([a, c]);
      await user.keyboard('{ArrowDown}');
      expect(b).toHaveFocus();
      expect(selected()).toEqual([b]);

      await rerender({ multiple: true, defaultValue: ['a', 'c'], activateOnFocus: false });
      await user.keyboard('{ArrowDown}');
      expect(c).toHaveFocus();
      expect(selected()).toEqual([b]);
    });
  });

  describe('keyboard navigation', () => {
    describe.each(selectionModes)('$name selection', ({ multiple }) => {
      const fruitItems: TestItemDef[] = [
        { value: 'a', text: 'Apple' },
        { value: 'b', text: 'Banana' },
        { value: 'c', text: 'Cherry' },
      ];

      it.each([
        { name: 'only moves focus by default', activateOnFocus: false },
        { name: 'selects the focused item with activateOnFocus', activateOnFocus: true },
      ])('$name on arrows, Home, End and typeahead', async ({ activateOnFocus }) => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          activateOnFocus,
          defaultValue: multiple ? ['a'] : 'a',
          onValueChange: handleValueChange,
          items: fruitItems,
        });
        const [apple, banana, cherry] = screen.getAllByRole('option');
        flushSync(() => apple.focus());
        expect(screen.getAllByRole('option', { selected: true })).toEqual([apple]);

        await user.keyboard('{ArrowDown}');
        expect(banana).toHaveFocus();
        await user.keyboard('{End}');
        expect(cherry).toHaveFocus();
        await user.keyboard('{Home}');
        expect(apple).toHaveFocus();
        await user.keyboard('b');
        expect(banana).toHaveFocus();
        expect(banana).toHaveAttribute('data-highlighted');
        expect(screen.getAllByRole('option', { selected: true })).toEqual([
          activateOnFocus ? banana : apple,
        ]);
        const values = activateOnFocus ? ['b', 'c', 'a', 'b'] : [];
        expect(
          handleValueChange.mock.calls.map(([value, details]) => [value, details.reason]),
        ).toEqual(values.map((value) => [multiple ? [value] : value, 'list-navigation']));
      });

      it.each([
        { name: 'Space', key: ' ' },
        { name: 'Enter', key: '{Enter}' },
      ])('applies click selection on $name after navigation', async ({ key }) => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          defaultValue: multiple ? ['a'] : 'a',
          onValueChange: handleValueChange,
          items: fruitItems,
        });
        const [apple, banana] = screen.getAllByRole('option');
        flushSync(() => apple.focus());
        await user.keyboard('{ArrowDown}');
        expect(banana).toHaveFocus();
        expect(banana).toHaveAttribute('aria-selected', 'false');

        await user.keyboard(key);
        expect(screen.getAllByRole('option', { selected: true })).toEqual(
          multiple === true ? [apple, banana] : [banana],
        );
        expect(handleValueChange).toHaveBeenCalledTimes(1);
        expect(handleValueChange.mock.calls[0][1].reason).toBe('item-press');
      });
    });

    it.each([
      { name: 'ArrowDown', init: { key: 'ArrowDown' }, prevented: true },
      { name: 'Shift+ArrowDown', init: { key: 'ArrowDown', shiftKey: true }, prevented: true },
      { name: 'ArrowRight', init: { key: 'ArrowRight' }, prevented: false },
    ])(
      'prevents the default action of $name on the last item: $prevented',
      async ({ init, prevented }) => {
        render(ListboxRootHost, {
          multiple: true,
          items: simpleItems(['a', 'b']),
        });
        const itemB = screen.getByRole('option', { name: 'b' });
        flushSync(() => itemB.focus());

        const notPrevented = await fireEvent.keyDown(itemB, init);

        expect(notPrevented).toBe(!prevented);
        expect(itemB).toHaveFocus();
        expect(itemB).toHaveAttribute('data-highlighted');
      },
    );

    it.each([
      { name: 'ArrowDown', key: '{ArrowDown}', expected: 'd' },
      { name: 'ArrowUp', key: '{ArrowUp}', expected: 'b' },
      { name: 'Home', key: '{Home}', expected: 'a' },
      { name: 'End', key: '{End}', expected: 'e' },
    ])('moves focus and the highlight to item $expected with $name', async ({ key, expected }) => {
      const user = userEvent.setup();
      render(ListboxRootHost, { items: simpleItems(['a', 'b', 'c', 'd', 'e']) });
      const itemC = screen.getByRole('option', { name: 'c' });
      flushSync(() => itemC.focus());
      expect(itemC).toHaveAttribute('data-highlighted');

      await user.keyboard(key);

      const target = screen.getByRole('option', { name: expected });
      expect(target).toHaveFocus();
      expect(target).toHaveAttribute('data-highlighted');
      expect(itemC).not.toHaveAttribute('data-highlighted');
    });

    it.each([
      { name: 'Enter', key: '{Enter}' },
      { name: 'Space', key: '[Space]' },
    ])('selects the focused item with $name', async ({ key }) => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });
      flushSync(() => screen.getByRole('option', { name: 'b' }).focus());
      expect(handleValueChange).not.toHaveBeenCalled();

      await user.keyboard(key);

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toBe('b');
    });

    it.each([
      { name: 'does not move focus', prevent: true, focused: 'b' },
      { name: 'moves focus', prevent: false, focused: 'c' },
    ])(
      '$name with ArrowDown when an item handler calls preventBaseUIHandler: $prevent',
      async ({ prevent, focused }) => {
        const user = userEvent.setup();
        render(ListboxRootHost, {
          items: [
            { value: 'a', text: 'a' },
            {
              value: 'b',
              text: 'b',
              onkeydown: (event: BaseUIEvent<KeyboardEvent>) => {
                if (prevent) {
                  event.preventBaseUIHandler();
                }
              },
            },
            { value: 'c', text: 'c' },
          ],
        });
        flushSync(() => screen.getByRole('option', { name: 'b' }).focus());
        expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();

        await user.keyboard('{ArrowDown}');

        expect(screen.getByRole('option', { name: focused })).toHaveFocus();
      },
    );
  });

  describe('Shift+press before any other press', () => {
    it('extends the range from the first selected item, and keeps extending from it', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['b', 'c'],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b', 'c', 'd', 'e']),
      });

      await fireEvent.click(screen.getByRole('option', { name: 'e' }), { shiftKey: true });
      expect(handleValueChange.mock.calls[0][0]).toEqual(['b', 'c', 'd', 'e']);

      await fireEvent.click(screen.getByRole('option', { name: 'd' }), { shiftKey: true });
      expect(handleValueChange.mock.calls[1][0]).toEqual(['b', 'c', 'd']);
    });
  });

  describe('multi-select keyboard navigation', () => {
    it('Space toggles the focused option on consecutive presses', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: [],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      const list = screen.getByRole('listbox');
      flushSync(() => list.focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
      await flushMicrotasks();

      const itemB = screen.getByRole('option', { name: 'b' });

      await fireEvent.keyDown(itemB, { key: ' ' });
      await flushMicrotasks();

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['b']);

      await fireEvent.keyDown(itemB, { key: ' ' });
      await flushMicrotasks();

      expect(handleValueChange).toHaveBeenCalledTimes(2);
      expect(handleValueChange.mock.calls[1][0]).toEqual([]);
    });

    it.each(multipleModes)(
      'Shift+Space selects up to the focused item and ignores a repeat in $name mode',
      async ({ multiple }) => {
        const user = userEvent.setup();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          defaultValue: ['a'],
          onValueChange: handleValueChange,
          items: simpleItems(['a', 'b', 'c', 'd']),
        });

        if (multiple === 'opt-in') {
          await user.keyboard('{Control>}');
        }
        await user.click(screen.getByRole('option', { name: 'b' }));
        expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'b']);

        await user.keyboard('{ArrowDown}{ArrowDown}');
        if (multiple === 'opt-in') {
          await user.keyboard('{/Control}');
        }
        expect(screen.getByRole('option', { name: 'd' })).toHaveFocus();
        expect(handleValueChange).toHaveBeenCalledTimes(1);

        await user.keyboard('{Shift>} {/Shift}');
        expect(handleValueChange).toHaveBeenCalledTimes(2);
        expect(handleValueChange.mock.calls[1][0]).toEqual(['a', 'b', 'c', 'd']);

        await user.keyboard('{Shift>} {/Shift}');
        expect(handleValueChange).toHaveBeenCalledTimes(2);
      },
    );

    it('Ctrl+A selects all options', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: [],
        onValueChange: handleValueChange,
      });

      const list = screen.getByRole('listbox');
      flushSync(() => list.focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'a', ctrlKey: true });
      await flushMicrotasks();

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'b', 'c']);
    });

    it.each([
      { name: 'multiple', props: { multiple: true as const, defaultValue: ['a', 'b'] } },
      { name: 'opt-in', props: { multiple: 'opt-in' as const, defaultValue: ['a', 'b'] } },
      { name: 'single', props: { defaultValue: 'a' } },
    ])('Escape keeps the $name selection and its default action', async ({ props }) => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        ...props,
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b']),
      });

      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      const notPrevented = await fireEvent.keyDown(itemA, { key: 'Escape' });

      expect(notPrevented).toBe(true);
      expect(handleValueChange).not.toHaveBeenCalled();
      expect(itemA).toHaveAttribute('aria-selected', 'true');
    });

    it('Ctrl+Shift+Home ignores disabled options in the selected range', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: [],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c' },
        ],
      });

      const list = screen.getByRole('listbox');
      flushSync(() => list.focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
      await flushMicrotasks();

      await fireEvent.keyDown(screen.getByRole('option', { name: 'b' }), { key: 'ArrowDown' });
      await flushMicrotasks();

      const itemC = screen.getByRole('option', { name: 'c' });
      await fireEvent.keyDown(itemC, { key: 'Home', ctrlKey: true, shiftKey: true });
      await flushMicrotasks();

      expect(handleValueChange).toHaveBeenCalledTimes(1);
      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'c']);
    });

    it.each(multipleModes)(
      'Shift+Arrow deselects preselected items that leave the range in $name mode',
      async ({ multiple }) => {
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          defaultValue: ['b', 'd'],
          onValueChange: handleValueChange,
          items: simpleItems(['a', 'b', 'c', 'd']),
        });

        const option = (name: string) => screen.getByRole('option', { name });
        flushSync(() => option('b').focus());

        await fireEvent.keyDown(option('b'), { key: 'ArrowDown', shiftKey: true });
        await flushMicrotasks();
        await fireEvent.keyDown(option('c'), { key: 'ArrowDown', shiftKey: true });
        await flushMicrotasks();
        expect(option('d')).toHaveFocus();
        expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b', 'd', 'c']);
        await fireEvent.keyDown(option('d'), { key: 'ArrowUp', shiftKey: true });
        await flushMicrotasks();
        expect(option('d')).toHaveAttribute('aria-selected', 'false');
        await fireEvent.keyDown(option('c'), { key: 'ArrowUp', shiftKey: true });
        await flushMicrotasks();
        await fireEvent.keyDown(option('b'), { key: 'ArrowUp', shiftKey: true });
        await flushMicrotasks();

        expect(option('a')).toHaveAttribute('data-highlighted');
        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([
          ['b', 'd', 'c'],
          ['b', 'c'],
          ['b'],
          ['b', 'a'],
        ]);
      },
    );

    it.each([
      { name: 'moves away', keys: '{ArrowDown}', focused: 'c', selection: ['a', 'b', 'c'] },
      {
        name: 'moves away and returns',
        keys: '{ArrowDown}{ArrowUp}',
        focused: 'b',
        selection: ['a', 'b'],
      },
    ])(
      'Shift+Arrow starts a new range after focus $name without Shift',
      async ({ keys, focused, selection }) => {
        const user = userEvent.setup();
        render(ListboxRootHost, { multiple: true, defaultValue: ['a'] });

        const option = (name: string) => screen.getByRole('option', { name });
        flushSync(() => option('a').focus());

        await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
        expect(option('b')).toHaveFocus();
        expect(option('b')).toHaveAttribute('aria-selected', 'true');
        await user.keyboard(keys);
        expect(option(focused)).toHaveFocus();
        await user.keyboard('{Shift>}{ArrowUp}{/Shift}');

        expect(
          screen.getAllByRole('option', { selected: true }).map((item) => item.textContent),
        ).toEqual(selection);
      },
    );

    it('Shift+Arrow starts from the item the selection moved to by typing, in opt-in mode', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        activateOnFocus: true,
        onValueChange: handleValueChange,
        items: simpleItems(['Apple', 'Banana', 'Cherry', 'Date']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      await fireEvent.click(option('Apple'));
      flushSync(() => option('Apple').focus());
      await fireEvent.click(option('Banana'), { shiftKey: true });
      flushSync(() => option('Banana').focus());
      await fireEvent.keyDown(option('Banana'), { key: 'C', shiftKey: true });
      await flushMicrotasks();
      expect(option('Cherry')).toHaveFocus();
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['Cherry']);

      await fireEvent.keyDown(option('Cherry'), { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['Cherry', 'Date']);
    });

    it.each(multipleModes)(
      'Shift+Arrow shrinks a Shift+click range and keeps unrelated selections in $name mode',
      async ({ multiple }) => {
        const user = userEvent.setup();
        render(ListboxRootHost, {
          multiple,
          defaultValue: ['a', 'd'],
          items: simpleItems(['a', 'b', 'c', 'd', 'e']),
        });
        const [outside, anchor, near, preselected, far] = screen.getAllByRole('option');
        const selected = () => screen.getAllByRole('option', { selected: true });

        expect(selected()).toEqual([outside, preselected]);
        await user.keyboard('{Control>}');
        await user.click(anchor);
        await user.keyboard('{/Control}{Shift>}');
        await user.click(far);
        expect(selected()).toEqual([outside, anchor, near, preselected, far]);

        await user.keyboard('{ArrowUp}{ArrowUp}{/Shift}');
        expect(near).toHaveFocus();
        expect(selected()).toEqual([outside, anchor, near]);
      },
    );

    it('Shift+Arrow continues a range made with Shift+Click', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: [],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b', 'c', 'd']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      await fireEvent.click(option('a'));
      flushSync(() => option('c').focus());
      await fireEvent.click(option('c'), { shiftKey: true });
      await flushMicrotasks();
      await fireEvent.keyDown(option('c'), { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();
      await fireEvent.keyDown(option('d'), { key: 'ArrowUp', shiftKey: true });
      await flushMicrotasks();
      await fireEvent.keyDown(option('c'), { key: 'ArrowUp', shiftKey: true });
      await flushMicrotasks();

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([
        ['a'],
        ['a', 'b', 'c'],
        ['a', 'b', 'c', 'd'],
        ['a', 'b', 'c'],
        ['a', 'b'],
      ]);
    });

    it('Shift+Click extends from the anchor of a range made with Shift+Arrow', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: [],
        onValueChange: handleValueChange,
        items: simpleItems(['a', 'b', 'c', 'd', 'e']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      await fireEvent.click(option('a'));
      flushSync(() => option('d').focus());
      await fireEvent.keyDown(option('d'), { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();
      await fireEvent.click(option('c'), { shiftKey: true });

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([
        ['a'],
        ['a', 'd', 'e'],
        ['a', 'd', 'c'],
      ]);
    });

    it('Shift+Arrow starts a new range from the focused item after typing moved focus', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        onValueChange: handleValueChange,
        items: simpleItems(['Apple', 'Cherry', 'Banana', 'Fig']),
      });

      const option = (name: string) => screen.getByRole('option', { name });
      flushSync(() => option('Apple').focus());

      await fireEvent.keyDown(option('Apple'), { key: 'B', shiftKey: true });
      await flushMicrotasks();
      expect(option('Banana')).toHaveFocus();

      await fireEvent.keyDown(option('Banana'), { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['Banana', 'Fig']);
    });

    it('keeps the selection when a Shift+Arrow range contains only disabled items', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        defaultValue: ['c'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a', disabled: true },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c' },
        ],
      });

      const option = (name: string) => screen.getByRole('option', { name });
      flushSync(() => option('a').focus());
      expect(option('c')).toHaveAttribute('aria-selected', 'true');
      await fireEvent.keyDown(option('a'), { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();

      expect(option('b')).toHaveFocus();
      expect(option('c')).toHaveAttribute('aria-selected', 'true');
      expect(handleValueChange).not.toHaveBeenCalled();
    });

    it('Shift+ArrowDown focuses disabled options without selecting them', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c' },
        ],
      });

      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      await fireEvent.keyDown(itemA, { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();

      expect(handleValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('option', { name: 'b' })).toHaveFocus();
    });

    it.each([
      {
        name: 'Ctrl+Shift+Home',
        key: 'Home',
        outside: 'd',
        focused: 'b',
        rangeEnd: 'a',
        range: ['d', 'a', 'b'],
        shiftClicked: 'c',
        extended: ['d', 'a', 'b', 'c'],
      },
      {
        name: 'Ctrl+Shift+End',
        key: 'End',
        outside: 'a',
        focused: 'c',
        rangeEnd: 'd',
        range: ['a', 'c', 'd'],
        shiftClicked: 'b',
        extended: ['a', 'c', 'd', 'b'],
      },
    ])(
      '$name selects up to the end of the list, preserving selections outside the range, and moves focus and the range anchor there',
      async ({ key, outside, focused, rangeEnd, range, shiftClicked, extended }) => {
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple: true,
          defaultValue: [],
          onValueChange: handleValueChange,
          items: simpleItems(['a', 'b', 'c', 'd']),
        });

        const option = (name: string) => screen.getByRole('option', { name });
        await fireEvent.click(option(outside));
        flushSync(() => option(focused).focus());
        expect(option(focused)).toHaveFocus();

        await fireEvent.keyDown(option(focused), { key, ctrlKey: true, shiftKey: true });
        await flushMicrotasks();

        expect(handleValueChange.mock.calls[1][0]).toEqual(range);
        expect(option(rangeEnd)).toHaveFocus();

        await fireEvent.click(option(shiftClicked), { shiftKey: true });
        expect(handleValueChange.mock.calls[2][0]).toEqual(extended);
        await fireEvent.click(option(rangeEnd), { shiftKey: true });
        expect(handleValueChange.mock.calls[3][0]).toEqual([outside, rangeEnd]);
      },
    );

    describe('horizontal orientation', () => {
      it.each([
        {
          name: 'Shift+ArrowRight extends the selection to the next option',
          key: 'ArrowRight',
          expected: [['b', 'c']],
        },
        { name: 'Shift+ArrowDown does not select', key: 'ArrowDown', expected: [] },
      ])('$name', async ({ key, expected }) => {
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple: true,
          orientation: 'horizontal',
          defaultValue: [],
          onValueChange: handleValueChange,
        });

        const list = screen.getByRole('listbox');
        flushSync(() => list.focus());
        await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowRight' });
        await flushMicrotasks();

        const itemB = screen.getByRole('option', { name: 'b' });
        expect(itemB).toHaveFocus();

        await fireEvent.keyDown(itemB, { key, shiftKey: true });
        await flushMicrotasks();

        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(expected);
      });
    });

    describe('horizontal RTL orientation', () => {
      it('Shift+ArrowLeft extends the selection to the next option in RTL', async () => {
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          direction: 'rtl',
          multiple: true,
          orientation: 'horizontal',
          defaultValue: [],
          onValueChange: handleValueChange,
        });

        const list = screen.getByRole('listbox');
        flushSync(() => list.focus());
        await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowLeft' });
        await flushMicrotasks();

        await fireEvent.keyDown(screen.getByRole('option', { name: 'b' }), {
          key: 'ArrowLeft',
          shiftKey: true,
        });
        await flushMicrotasks();

        expect(handleValueChange).toHaveBeenCalledTimes(1);
        expect(handleValueChange.mock.calls[0][0]).toEqual(['b', 'c']);
      });
    });
  });

  describe('disabled', () => {
    it('preserves selected items outside the Shift+Click range in opt-in mode', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: 'opt-in',
        defaultValue: ['a', 'b'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c' },
          { value: 'd', text: 'd' },
        ],
      });

      await user.keyboard('{Control>}');
      await user.click(screen.getByRole('option', { name: 'c' }));
      await user.keyboard('{/Control}');
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'b', 'c']);
      await user.keyboard('{Shift>}');
      await user.click(screen.getByRole('option', { name: 'd' }));
      await user.keyboard('{/Shift}');

      expect(handleValueChange).toHaveBeenLastCalledWith(['a', 'b', 'c', 'd'], expect.anything());
    });

    it('moves a single selection off a selected disabled item when another item is clicked', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        defaultValue: 'c',
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b' },
          { value: 'c', text: 'c', disabled: true },
        ],
      });

      expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('aria-selected', 'true');

      await user.click(screen.getByRole('option', { name: 'a' }));

      expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(['a']);
    });

    it('keeps a selected disabled item selected when Ctrl+A selects all', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['b'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c', disabled: true },
        ],
      });

      flushSync(() => screen.getByRole('option', { name: 'a' }).focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'a', ctrlKey: true });

      expect(handleValueChange.mock.calls[0][0]).toEqual(['a', 'b']);
    });

    it.each([
      { name: 'Enter', key: 'Enter' },
      { name: 'Space', key: ' ' },
      { name: 'click', key: null },
    ])('does not select a focused disabled item on $name', async ({ key }) => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
        ],
      });

      const itemB = screen.getByRole('option', { name: 'b' });
      flushSync(() => itemB.focus());
      expect(itemB).toHaveAttribute('data-highlighted');

      if (key === null) {
        await user.click(itemB);
      } else {
        await fireEvent.keyDown(itemB, { key });
        await fireEvent.keyUp(itemB, { key });
      }
      await flushMicrotasks();

      expect(handleValueChange).not.toHaveBeenCalled();
    });

    it('ignores a press on a disabled item, so a range still extends from the earlier press', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a', disabled: true },
          { value: 'b', text: 'b' },
          { value: 'c', text: 'c' },
          { value: 'd', text: 'd' },
        ],
      });

      const option = (name: string) => screen.getByRole('option', { name });
      await fireEvent.click(option('c'));
      await fireEvent.click(option('a'));
      await fireEvent.click(option('d'), { shiftKey: true });

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['c', 'd']);
    });

    it('ignores disabled items when selecting and shrinking a range', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['b'],
        onValueChange: handleValueChange,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b', disabled: true },
          { value: 'c', text: 'c', disabled: true },
          { value: 'd', text: 'd' },
        ],
      });

      await user.click(screen.getByRole('option', { name: 'a' }));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b', 'a']);
      await user.keyboard('{Shift>}');
      await user.click(screen.getByRole('option', { name: 'd' }));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b', 'a', 'd']);
      await user.click(screen.getByRole('option', { name: 'a' }));
      await user.keyboard('{/Shift}');
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['b', 'a']);
    });
  });

  describe('prop: disabled', () => {
    it.each([
      { name: 'stays on an item', start: 1 },
      { name: 'moves between items', start: 0 },
    ])('restores the highlight and tab stop when focus $name while disabled', async ({ start }) => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, { disabled: false, value: 'a' });
      const items = screen.getAllByRole('option');
      const [, b, c] = items;
      flushSync(() => items[start].focus());
      expect(items[start]).toHaveAttribute('data-highlighted');
      await rerender({ disabled: true, value: 'a' });
      expect(items[start]).not.toHaveAttribute('data-highlighted');
      flushSync(() => b.focus());
      expect(b).not.toHaveAttribute('data-highlighted');
      expect(b.tabIndex).toBe(-1);
      await rerender({ disabled: true, value: 'c' });
      await rerender({ disabled: false, value: 'c' });
      expect(b).toHaveFocus();
      expect(b).toHaveAttribute('data-highlighted');
      expect(b.tabIndex).toBe(0);
      await user.keyboard('{ArrowDown}');
      expect(c).toHaveFocus();
    });

    it('does not select an item on click', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        disabled: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
      });

      await user.click(screen.getByRole('option', { name: 'b' }));

      expect(handleValueChange).not.toHaveBeenCalled();
    });

    it('marks the list and its items as disabled and takes them out of the tab order', () => {
      render(ListboxRootHost, { multiple: true, disabled: true, defaultValue: ['a'] });

      const list = screen.getByRole('listbox');
      expect(list).toHaveAttribute('data-disabled');
      expect(list).toHaveAttribute('tabindex', '-1');
      const options = screen.getAllByRole('option');
      expect(options.map((option) => option.getAttribute('aria-disabled'))).toEqual([
        'true',
        'true',
        'true',
      ]);
      expect(options.map((option) => option.hasAttribute('data-disabled'))).toEqual([
        true,
        true,
        true,
      ]);
      expect(options.map((option) => option.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1']);
    });

    it('keeps focus on the disabled list when focused by script', () => {
      render(ListboxRootHost, { multiple: true, disabled: true, defaultValue: ['a'] });
      const list = screen.getByRole('listbox');
      expect(list).not.toHaveFocus();
      flushSync(() => list.focus());
      expect(list).toHaveFocus();
    });

    it.each([
      { name: 'ArrowDown', init: { key: 'ArrowDown' } },
      { name: 'End', init: { key: 'End' } },
      { name: 'Shift+ArrowDown', init: { key: 'ArrowDown', shiftKey: true } },
      { name: 'a typed character', init: { key: 'c' } },
      { name: 'Ctrl+A', init: { key: 'a', ctrlKey: true } },
      { name: 'Enter', init: { key: 'Enter' } },
      { name: 'Space', init: { key: ' ' } },
    ])('ignores $name', async ({ init }) => {
      const handleValueChange = vi.fn();
      const handleItemHighlighted = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        disabled: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        onItemHighlighted: handleItemHighlighted,
      });

      const itemB = screen.getByRole('option', { name: 'b' });
      flushSync(() => itemB.focus());

      await fireEvent.keyDown(itemB, init);
      await fireEvent.keyUp(itemB, init);
      await flushMicrotasks();

      expect(itemB).toHaveFocus();
      expect(handleValueChange).not.toHaveBeenCalled();
      expect(handleItemHighlighted).not.toHaveBeenCalled();
    });
  });

  describe('typeahead', () => {
    it('narrows the match as more characters are typed', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, {
        items: [
          { value: 'apple', text: 'Apple' },
          { value: 'cherry', text: 'Cherry' },
          { value: 'chocolate', text: 'Chocolate' },
        ],
      });
      flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

      await user.keyboard('c');
      expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus();

      await user.keyboard('ho');
      expect(screen.getByRole('option', { name: 'Chocolate' })).toHaveFocus();
    });

    it('matches a selected item by its text without the indicator', async () => {
      const user = userEvent.setup();
      render(ListboxRootHost, {
        defaultValue: 'banana',
        items: [
          { value: 'apple', text: 'Apple' },
          { value: 'banana', text: 'Banana', indicator: '✔️' },
        ],
      });
      flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

      await user.keyboard('b');

      expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
    });

    it('matches the current label prop of an item', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        items: [
          { value: 'apple', text: 'Apple' },
          { value: 'status', text: 'Status', label: 'Draft' },
        ],
      });
      await rerender({
        items: [
          { value: 'apple', text: 'Apple' },
          { value: 'status', text: 'Status', label: 'Published' },
        ],
      });
      flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

      await user.keyboard('p');

      expect(screen.getByRole('option', { name: 'Status' })).toHaveFocus();
    });

    it('matches the current text of an item whose content changed', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        items: [
          { value: 'archived', text: 'Archived' },
          { value: 'status', text: 'Draft' },
        ],
      });
      await rerender({
        items: [
          { value: 'archived', text: 'Archived' },
          { value: 'status', text: 'Published' },
        ],
      });
      flushSync(() => screen.getByRole('option', { name: 'Archived' }).focus());

      await user.keyboard('p');

      expect(screen.getByRole('option', { name: 'Published' })).toHaveFocus();
    });

    describe('other key handlers', () => {
      it('lets a key that matches no item reach handlers on the item, the list and outside', async () => {
        const user = userEvent.setup();
        const handleItemKeyDown = vi.fn();
        const handleListKeyDown = vi.fn();
        const handleDocumentKeyDown = vi.fn();
        document.addEventListener('keydown', handleDocumentKeyDown);

        try {
          render(ListboxRootHost, {
            onListKeyDown: handleListKeyDown,
            items: [
              { value: 'apple', text: 'Apple', onkeydown: handleItemKeyDown },
              { value: 'banana', text: 'Banana' },
            ],
          });
          flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());
          await user.keyboard('x');

          expect(handleItemKeyDown).toHaveBeenCalledTimes(1);
          expect(handleListKeyDown).toHaveBeenCalledTimes(1);
          expect(handleDocumentKeyDown).toHaveBeenCalledTimes(1);
        } finally {
          document.removeEventListener('keydown', handleDocumentKeyDown);
        }
      });

      it('keeps a key that matches an item from reaching handlers outside the list', async () => {
        const user = userEvent.setup();
        const handleDocumentKeyDown = vi.fn();
        document.addEventListener('keydown', handleDocumentKeyDown);

        try {
          render(ListboxRootHost, {
            items: [
              { value: 'apple', text: 'Apple' },
              { value: 'banana', text: 'Banana' },
            ],
          });
          flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());
          await user.keyboard('b');

          expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
          expect(handleDocumentKeyDown).not.toHaveBeenCalled();
        } finally {
          document.removeEventListener('keydown', handleDocumentKeyDown);
        }
      });

      it.each([
        { name: 'does not match', prevent: true, focused: 'Apple' },
        { name: 'matches', prevent: false, focused: 'Banana' },
      ])(
        '$name an item when an item handler calls preventBaseUIHandler: $prevent',
        async ({ prevent, focused }) => {
          const user = userEvent.setup();
          render(ListboxRootHost, {
            items: [
              {
                value: 'apple',
                text: 'Apple',
                onkeydown: (event: BaseUIEvent<KeyboardEvent>) => {
                  if (prevent) {
                    event.preventBaseUIHandler();
                  }
                },
              },
              { value: 'banana', text: 'Banana' },
            ],
          });
          flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());
          await user.keyboard('b');

          expect(screen.getByRole('option', { name: focused })).toHaveFocus();
        },
      );

      it.each([
        { name: 'does not match', prevent: true, focused: 'Apple' },
        { name: 'matches', prevent: false, focused: 'Banana' },
      ])(
        '$name an item when a list handler calls preventBaseUIHandler: $prevent',
        async ({ prevent, focused }) => {
          const user = userEvent.setup();
          render(ListboxRootHost, {
            onListKeyDown: (event: BaseUIEvent<KeyboardEvent>) => {
              if (prevent) {
                event.preventBaseUIHandler();
              }
            },
            items: [
              { value: 'apple', text: 'Apple' },
              { value: 'banana', text: 'Banana' },
            ],
          });
          flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());
          await user.keyboard('b');

          expect(screen.getByRole('option', { name: focused })).toHaveFocus();
        },
      );
    });

    describe('typing session', () => {
      afterEach(() => {
        vi.useRealTimers();
      });

      const fruitItems: TestItemDef[] = [
        { value: 'apple', text: 'Apple' },
        { value: 'banana', text: 'Banana' },
        { value: 'cherry', text: 'Cherry' },
        { value: 'bacon', text: 'Bacon' },
        { value: 'banana split', text: 'Banana split' },
      ];

      async function type(key: string) {
        await fireEvent.keyDown(document.activeElement as HTMLElement, { key });
        await flushMicrotasks();
      }

      it('keeps the first match while it matches the whole search', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, { items: fruitItems });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();

        await type('a');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
      });

      it('starts a new search from the focused item after a pause', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, { items: fruitItems });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();

        vi.advanceTimersByTime(500);
        await type('a');
        expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
      });

      it('selects with Space and starts a new search once the search has ended', async () => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, { items: fruitItems, onValueChange: handleValueChange });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();

        vi.advanceTimersByTime(500);
        await type(' ');
        await fireEvent.keyUp(document.activeElement as HTMLElement, { key: ' ' });
        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(['banana']);

        await type('c');
        expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus();
      });

      it('cycles through matches when the same letter is typed again', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, { items: fruitItems });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        await type('b');
        expect(screen.getByRole('option', { name: 'Bacon' })).toHaveFocus();
      });

      it('continues a multi-word search without selecting the focused item on Space', async () => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        const handleClick = vi.fn();
        render(ListboxRootHost, {
          defaultValue: 'chicago',
          onValueChange: handleValueChange,
          items: [
            { value: 'chicago', text: 'Chicago' },
            { value: 'new-york', text: 'New York', onclick: handleClick },
            { value: 'new-jersey', text: 'New Jersey' },
            { value: 'japan', text: 'Japan' },
          ],
        });
        const chicago = screen.getByRole('option', { name: 'Chicago' });
        flushSync(() => chicago.focus());
        expect(chicago).toHaveAttribute('aria-selected', 'true');

        await type('n');
        await type('e');
        await type('w');
        const newYork = screen.getByRole('option', { name: 'New York' });
        expect(newYork).toHaveFocus();
        await type(' ');
        await fireEvent.keyUp(newYork, { key: ' ' });
        await type('j');

        expect(screen.getByRole('option', { name: 'New Jersey' })).toHaveFocus();
        expect(chicago).toHaveAttribute('aria-selected', 'true');
        expect(handleClick).not.toHaveBeenCalled();
        expect(handleValueChange).not.toHaveBeenCalled();
      });

      it('moves focus on Space when only a longer label matches the search', async () => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, { items: fruitItems, onValueChange: handleValueChange });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        for (const key of 'banana') {
          await type(key);
        }
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();
        await type(' ');
        await fireEvent.keyUp(document.activeElement as HTMLElement, { key: ' ' });

        expect(screen.getByRole('option', { name: 'Banana split' })).toHaveFocus();
        expect(handleValueChange).not.toHaveBeenCalled();
      });

      it('cycles through matches even when another label starts with a different doubled letter', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, {
          items: [
            { value: 'aaron', text: 'Aaron' },
            { value: 'bob', text: 'Bob' },
            { value: 'bill', text: 'Bill' },
          ],
        });
        flushSync(() => screen.getByRole('option', { name: 'Aaron' }).focus());
        await type('b');
        expect(screen.getByRole('option', { name: 'Bob' })).toHaveFocus();
        await type('b');
        expect(screen.getByRole('option', { name: 'Bill' })).toHaveFocus();
      });

      it.each([
        { name: 'propagates', allow: true, calls: 1 },
        { name: 'stops', allow: false, calls: 0 },
      ])(
        '$name a matching key in opt-in mode when allowPropagation is called: $allow',
        async ({ allow, calls }) => {
          vi.useFakeTimers();
          const onKeyDown = vi.fn();
          render(ListboxRootHost, {
            outerKeyDown: onKeyDown,
            multiple: 'opt-in',
            activateOnFocus: true,
            onValueChange: (_: any, details: ListboxRootChangeEventDetails) => {
              if (allow) {
                details.allowPropagation();
              }
            },
            items: [
              { value: 'a', text: 'Apple' },
              { value: 'b', text: 'Banana' },
            ],
          });
          flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());
          await type('b');
          expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('data-selected');
          expect(onKeyDown).toHaveBeenCalledTimes(calls);
        },
      );

      it('starts a new search after Enter pressed the match', async () => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, { items: fruitItems, onValueChange: handleValueChange });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        const banana = screen.getByRole('option', { name: 'Banana' });
        expect(banana).toHaveFocus();

        await type('Enter');
        await fireEvent.keyUp(banana, { key: 'Enter' });
        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(['banana']);

        await type('a');
        expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
      });

      it.each([
        { name: 'onkeydown prop', useRenderListKeyDown: false },
        { name: 'render snippet onkeydown', useRenderListKeyDown: true },
      ])(
        'starts a new search after an item handler prevents a key when the list has $name',
        async ({ useRenderListKeyDown }) => {
          vi.useFakeTimers();
          const handleListKeyDown = vi.fn();
          render(ListboxRootHost, {
            onListKeyDown: handleListKeyDown,
            useRenderListKeyDown,
            items: [
              { value: 'apple', text: 'Apple' },
              {
                value: 'banana',
                text: 'Banana',
                onkeydown: (event: BaseUIEvent<KeyboardEvent>) => {
                  if (event.key === 'x') {
                    event.preventBaseUIHandler();
                  }
                },
              },
            ],
          });
          flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

          await type('b');
          const banana = screen.getByRole('option', { name: 'Banana' });
          expect(banana).toHaveFocus();

          await type('x');
          expect(handleListKeyDown).toHaveBeenCalled();

          await type('a');
          expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
        },
      );

      it.each([
        { name: 'Ctrl+A', keyEvent: { key: 'a', ctrlKey: true }, disabledApple: false },
        { name: 'ArrowUp at the first item', keyEvent: { key: 'ArrowUp' }, disabledApple: false },
        { name: 'Home at the first item', keyEvent: { key: 'Home' }, disabledApple: false },
        { name: 'Escape', keyEvent: { key: 'Escape' }, disabledApple: false },
        { name: 'Enter on a disabled item', keyEvent: { key: 'Enter' }, disabledApple: true },
      ])(
        'starts a new search after $name keeps focus on the match',
        async ({ keyEvent, disabledApple }) => {
          vi.useFakeTimers();
          render(ListboxRootHost, {
            multiple: true,
            items: [
              { value: 'apple', text: 'Apple', disabled: disabledApple },
              { value: 'banana', text: 'Banana' },
              { value: 'cherry', text: 'Cherry' },
            ],
          });
          const apple = screen.getByRole('option', { name: 'Apple' });
          const banana = screen.getByRole('option', { name: 'Banana' });
          flushSync(() => banana.focus());

          await type('a');
          expect(apple).toHaveFocus();

          await fireEvent.keyDown(apple, keyEvent);
          await flushMicrotasks();
          expect(apple).toHaveFocus();

          await type('b');
          expect(banana).toHaveFocus();
        },
      );

      it('keeps the typing session across Shift when typing an uppercase letter', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, { items: fruitItems });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        const banana = screen.getByRole('option', { name: 'Banana' });
        expect(banana).toHaveFocus();

        await fireEvent.keyDown(banana, { key: 'Shift', shiftKey: true });
        await fireEvent.keyDown(banana, { key: 'A', shiftKey: true });
        await flushMicrotasks();

        expect(banana).toHaveFocus();
      });

      it.each([
        {
          name: 'Enter',
          press: async (item: HTMLElement) => {
            await fireEvent.keyDown(item, { key: 'Enter' });
            await fireEvent.keyUp(item, { key: 'Enter' });
          },
        },
        {
          name: 'Ctrl+Space',
          press: async (item: HTMLElement) => {
            await fireEvent.keyDown(item, { key: ' ', ctrlKey: true });
            await fireEvent.keyUp(item, { key: ' ', ctrlKey: true });
          },
        },
        {
          name: 'a click',
          press: async (item: HTMLElement) => {
            await fireEvent.click(item, { detail: 1 });
          },
        },
      ])('toggles the match with Space after $name pressed it', async ({ press }) => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple: true,
          onValueChange: handleValueChange,
          items: [
            { value: 'apple', text: 'Apple' },
            { value: 'banana', text: 'Banana' },
            { value: 'cherry', text: 'Cherry' },
          ],
        });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        const banana = screen.getByRole('option', { name: 'Banana' });
        expect(banana).toHaveFocus();

        await press(banana);
        await flushMicrotasks();
        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['banana']]);

        await type(' ');
        await fireEvent.keyUp(banana, { key: ' ' });

        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['banana'], []]);
      });

      it.each([
        { name: 'an arrow key', moveFocus: async () => type('ArrowDown') },
        {
          name: 'another way',
          moveFocus: async () => {
            flushSync(() => screen.getByRole('option', { name: 'Cherry' }).focus());
          },
        },
      ])('selects with Space once $name moved focus off the match', async ({ moveFocus }) => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple: true,
          onValueChange: handleValueChange,
          items: [
            { value: 'apple', text: 'Apple' },
            { value: 'banana', text: 'Banana' },
            { value: 'cherry', text: 'Cherry' },
          ],
        });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();

        await moveFocus();
        const cherry = screen.getByRole('option', { name: 'Cherry' });
        expect(cherry).toHaveFocus();

        await type(' ');
        await fireEvent.keyUp(cherry, { key: ' ' });

        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual([['cherry']]);
      });

      it('selects with Space after focus left the match and came back', async () => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, { items: fruitItems, onValueChange: handleValueChange });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        const banana = screen.getByRole('option', { name: 'Banana' });
        expect(banana).toHaveFocus();

        flushSync(() => screen.getByRole('option', { name: 'Cherry' }).focus());
        flushSync(() => banana.focus());
        await type(' ');
        await fireEvent.keyUp(banana, { key: ' ' });

        expect(handleValueChange.mock.calls.map((call) => call[0])).toEqual(['banana']);
      });

      it('starts a new search after an arrow key moved focus off the match', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, { items: fruitItems });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();

        await type('ArrowDown');
        expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus();

        await type('a');
        expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
      });

      it('starts a new search after focus leaves the list', async () => {
        vi.useFakeTimers();
        render(ListboxRootHost, {
          outsideButton: true,
          items: [
            { value: 'apple', text: 'Apple' },
            { value: 'banana', text: 'Banana' },
            { value: 'cherry', text: 'Cherry' },
          ],
        });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('b');
        expect(screen.getByRole('option', { name: 'Banana' })).toHaveFocus();

        flushSync(() => screen.getByRole('button', { name: 'Outside' }).focus());
        flushSync(() => screen.getByRole('option', { name: 'Banana' }).focus());
        await type('c');

        expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus();
      });

      it.each([
        {
          name: 'Shift+Space selects a range with multiple selection',
          multiple: true as const,
          modifier: { shiftKey: true },
          expected: ['apple', 'banana', 'cherry'],
        },
        {
          name: 'Ctrl+Space toggles the focused item in opt-in mode',
          multiple: 'opt-in' as const,
          modifier: { ctrlKey: true },
          expected: ['apple', 'cherry'],
        },
      ])('$name while a search is in progress', async ({ multiple, modifier, expected }) => {
        vi.useFakeTimers();
        const handleValueChange = vi.fn();
        render(ListboxRootHost, {
          multiple,
          defaultValue: ['apple'],
          onValueChange: handleValueChange,
          items: [
            { value: 'apple', text: 'Apple' },
            { value: 'banana', text: 'Banana' },
            { value: 'cherry', text: 'Cherry' },
          ],
        });
        flushSync(() => screen.getByRole('option', { name: 'Apple' }).focus());

        await type('c');
        expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus();
        expect(handleValueChange).not.toHaveBeenCalled();

        const cherry = screen.getByRole('option', { name: 'Cherry' });
        await fireEvent.keyDown(cherry, { key: ' ', ...modifier });
        await fireEvent.keyUp(cherry, { key: ' ', ...modifier });
        await flushMicrotasks();

        expect(handleValueChange).toHaveBeenCalledTimes(1);
        expect(handleValueChange.mock.calls[0][0]).toEqual(expected);
      });
    });
  });

  describe('an item with a null value', () => {
    const nullItems: TestItemDef[] = [
      { key: 'none', value: null, text: 'None' },
      { key: 'a', value: 'a', text: 'a' },
    ];

    it.each([
      {
        name: 'not selected while the value is another item',
        props: { defaultValue: 'a' },
        expected: 'false',
      },
      { name: 'selected while the value is null', props: { value: null }, expected: 'true' },
    ])('is $name', ({ props, expected }) => {
      render(ListboxRootHost, { ...props, items: nullItems });
      expect(screen.getByRole('option', { name: 'None' })).toHaveAttribute(
        'aria-selected',
        expected,
      );
    });

    it('becomes selected when pressed', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        defaultValue: 'a',
        onValueChange: handleValueChange,
        items: nullItems,
      });

      await user.click(screen.getByRole('option', { name: 'None' }));

      expect(handleValueChange.mock.calls[0][0]).toBe(null);
      expect(screen.getByRole('option', { name: 'None' })).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('selected values that no item has', () => {
    const filteredItems = simpleItems(['c', 'd', 'e']);

    it('drops them when Ctrl+A selects every item', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        items: filteredItems,
      });

      flushSync(() => screen.getByRole('option', { name: 'c' }).focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'a', ctrlKey: true });

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['c', 'd', 'e']);
    });

    it('keeps them when Shift+Click selects and shrinks a range', async () => {
      const user = userEvent.setup();
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        items: filteredItems,
      });

      await user.click(screen.getByRole('option', { name: 'c' }));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'c']);
      await user.keyboard('{Shift>}');
      await user.click(screen.getByRole('option', { name: 'd' }));
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'c', 'd']);
      await user.click(screen.getByRole('option', { name: 'c' }));
      await user.keyboard('{/Shift}');
      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'c']);
    });

    it('keeps them when Ctrl+Shift+End adds a range to the selection', async () => {
      const handleValueChange = vi.fn();
      render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['a'],
        onValueChange: handleValueChange,
        items: filteredItems,
      });

      flushSync(() => screen.getByRole('option', { name: 'd' }).focus());
      await fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'End',
        ctrlKey: true,
        shiftKey: true,
      });

      expect(handleValueChange.mock.lastCall?.[0]).toEqual(['a', 'd', 'e']);
    });
  });

  describe('range selection when the items change', () => {
    const option = (name: string) => screen.getByRole('option', { name });
    const selected = () =>
      screen.getAllByRole('option', { selected: true }).map((item) => item.textContent);

    it.each(multipleModes)(
      'keeps a selection revealed between the endpoints when shrinking a filtered range in $name mode',
      async ({ multiple }) => {
        const user = userEvent.setup();
        const { rerender } = render(ListboxRootHost, {
          multiple,
          defaultValue: ['b'],
          items: simpleItems(['a', 'b', 'c']),
        });
        expect(selected()).toEqual(['b']);
        await rerender({ multiple, defaultValue: ['b'], items: simpleItems(['a', 'c']) });

        if (multiple === 'opt-in') {
          await user.keyboard('{Control>}');
        }
        await user.click(option('a'));
        if (multiple === 'opt-in') {
          await user.keyboard('{/Control}');
        }
        await user.keyboard('{Shift>}');
        await user.click(option('c'));
        expect(selected()).toEqual(['a', 'c']);
        await rerender({ multiple, defaultValue: ['b'], items: simpleItems(['a', 'b', 'c']) });
        expect(selected()).toEqual(['a', 'b', 'c']);

        await user.click(option('a'));
        await user.keyboard('{/Shift}');
        expect(selected()).toEqual(['a', 'b']);
      },
    );

    it('shrinks a Shift+click range with Shift+Arrow after its members move', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        multiple: true,
        items: simpleItems(['a', 'b', 'c', 'd']),
      });
      await user.click(option('a'));
      await user.keyboard('{Shift>}');
      await user.click(option('d'));
      expect(selected()).toEqual(['a', 'b', 'c', 'd']);

      await rerender({ multiple: true, items: simpleItems(['a', 'b', 'd', 'c']) });
      expect(option('d')).toHaveFocus();
      await user.keyboard('{ArrowUp}{/Shift}');
      expect(option('b')).toHaveFocus();
      expect(selected()).toEqual(['a', 'b']);
    });

    it('keeps range members that became disabled or filtered out before shrinking', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        multiple: true,
        items: simpleItems(['a', 'b', 'c', 'd']),
      });
      await user.click(option('a'));
      await user.keyboard('{Shift>}');
      await user.click(option('d'));
      expect(selected()).toEqual(['a', 'b', 'c', 'd']);

      await rerender({
        multiple: true,
        items: [
          { value: 'a', text: 'a' },
          { value: 'c', text: 'c', disabled: true },
          { value: 'd', text: 'd' },
        ],
      });
      await user.click(option('a'));
      await user.keyboard('{/Shift}');
      expect(selected()).toEqual(['a', 'c']);
      await rerender({
        multiple: true,
        items: [
          { value: 'a', text: 'a' },
          { value: 'b', text: 'b' },
          { value: 'c', text: 'c', disabled: false },
          { value: 'd', text: 'd' },
        ],
      });
      expect(selected()).toEqual(['a', 'b', 'c']);
    });

    it('extends a Shift+press range from the pressed item after earlier items are removed', async () => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        multiple: true,
        defaultValue: ['f'],
        items: simpleItems(['a', 'b', 'c', 'd', 'e', 'f']),
      });
      await user.click(option('c'));
      await rerender({
        multiple: true,
        defaultValue: ['f'],
        items: simpleItems(['c', 'd', 'e', 'f']),
      });
      expect(selected()).toEqual(['c', 'f']);
      await user.keyboard('{Shift>}');
      await user.click(option('e'));
      await user.keyboard('{/Shift}');

      expect(selected()).toEqual(['c', 'd', 'e', 'f']);
    });
  });

  it('keeps focus on the focused item when another item is removed', async () => {
    const { rerender } = render(ListboxRootHost, {
      items: simpleItems(['a', 'b', 'c', 'd', 'e']),
    });
    const itemD = screen.getByRole('option', { name: 'd' });
    flushSync(() => itemD.focus());
    expect(itemD).toHaveFocus();

    await rerender({ items: simpleItems(['a', 'c', 'd', 'e']) });

    expect(itemD).toHaveFocus();
    expect(itemD).toHaveAttribute('data-highlighted');
    expect(itemD).toHaveAttribute('tabindex', '0');

    flushSync(() => screen.getByRole('listbox').focus());

    expect(itemD).toHaveFocus();
  });

  describe('focus when the items change', () => {
    it.each([
      {
        name: 'the item that took its position, with the selected item before it',
        selected: 'a',
        removed: 'b',
        expected: 'c',
        previous: 'a',
      },
      {
        name: 'the item that took its position, with the selected item right after it',
        selected: 'c',
        removed: 'b',
        expected: 'c',
        previous: 'a',
      },
      {
        name: 'the item that took its position, with the selected item further after it',
        selected: 'e',
        removed: 'b',
        expected: 'c',
        previous: 'a',
      },
      {
        name: 'the last item when the focused item was the last one',
        selected: undefined,
        removed: 'e',
        expected: 'd',
        previous: 'c',
      },
    ])('moves focus to $name', async ({ selected, removed, expected, previous }) => {
      const user = userEvent.setup();
      const names = ['a', 'b', 'c', 'd', 'e'];
      const { rerender } = render(ListboxRootHost, {
        defaultValue: selected,
        items: simpleItems(names),
      });
      flushSync(() => screen.getByRole('option', { name: removed }).focus());
      expect(screen.getByRole('option', { name: removed })).toHaveFocus();

      await rerender({
        defaultValue: selected,
        items: simpleItems(names.filter((name) => name !== removed)),
      });

      const nextItem = screen.getByRole('option', { name: expected });
      expect(nextItem).toHaveFocus();
      expect(
        screen.getAllByRole('option').filter((option) => option.getAttribute('tabindex') === '0'),
      ).toEqual([nextItem]);

      await user.keyboard('{ArrowUp}');

      expect(screen.getByRole('option', { name: previous })).toHaveFocus();
    });

    it('keeps the highlight and tab stop on a focused slotted item when an earlier item is removed', async () => {
      const user = userEvent.setup();
      const host = document.body.appendChild(document.createElement('div'));
      const root = host.attachShadow({ mode: 'open' });
      const container = root.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());

      const { rerender } = render(ListboxRootHost, {
        props: {
          slottedHost: host,
          items: simpleItems(['a', 'b', 'c', 'd']),
        },
        target: container,
      });
      const [, itemB, itemC] = within(host).getAllByRole('option');
      flushSync(() => itemB.focus());
      expect(itemB).toHaveFocus();
      expect(root.activeElement).toBeNull();
      expect(itemB).toHaveAttribute('data-highlighted');

      await rerender({
        slottedHost: host,
        items: simpleItems(['b', 'c', 'd']),
      });

      expect(itemB).toHaveFocus();
      expect(itemB).toHaveAttribute('data-highlighted');
      expect(itemB.tabIndex).toBe(0);

      await user.keyboard('{ArrowDown}');
      expect(itemC).toHaveFocus();
    });

    it('keeps focus on the list when the focused item is removed while disabled', async () => {
      const { rerender } = render(ListboxRootHost, {
        disabled: true,
        items: simpleItems(['a', 'b']),
      });
      const itemA = screen.getByRole('option', { name: 'a' });
      flushSync(() => itemA.focus());
      expect(itemA).toHaveFocus();

      await rerender({ disabled: true, items: simpleItems(['b']) });

      expect(screen.getByRole('listbox')).toHaveFocus();
    });

    it('moves focus to the tab stop when the window does not have focus', async () => {
      const { rerender } = render(ListboxRootHost, {
        items: simpleItems(['a', 'b', 'c']),
      });
      const itemB = screen.getByRole('option', { name: 'b' });
      flushSync(() => itemB.focus());
      // The document keeps its focused element while the window doesn't have focus.
      await fireEvent.blur(itemB);
      await flushMicrotasks();
      expect(itemB).toHaveFocus();

      await rerender({ items: simpleItems(['a', 'c']) });
      // The window gets focus back, which the document's focused element receives.
      await fireEvent.focus(document.activeElement as HTMLElement);
      await flushMicrotasks();

      const itemA = screen.getByRole('option', { name: 'a' });
      expect(itemA).toHaveFocus();
      expect(itemA).toHaveAttribute('data-highlighted');
    });

    it.each([
      { name: 'at the same position', next: ['a', 'b', 'c'], index: 1 },
      { name: 'at another position', next: ['b', 'a', 'c'], index: 0 },
    ])('returns focus to the item when it renders again $name', async ({ next, index }) => {
      const user = userEvent.setup();
      const { rerender } = render(ListboxRootHost, {
        items: simpleItems(['a', 'b', 'c']),
      });
      const itemB = screen.getByRole('option', { name: 'b' });
      flushSync(() => itemB.focus());
      expect(itemB).toHaveFocus();

      // Another key makes Svelte replace every item's element.
      await rerender({ items: simpleItems(next, 'next-') });

      const nextItemB = screen.getByRole('option', { name: 'b' });
      expect(nextItemB).not.toBe(itemB);
      expect(nextItemB).toHaveFocus();
      expect(nextItemB).toHaveAttribute('tabindex', '0');

      await user.keyboard('{ArrowDown}');
      expect(screen.getAllByRole('option')[index + 1]).toHaveFocus();
    });
  });
});
