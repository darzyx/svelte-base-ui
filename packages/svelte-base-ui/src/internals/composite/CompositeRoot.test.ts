import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { gridNavigation } from './gridNavigation.js';
import CompositeRootFixture from '../__fixtures__/CompositeRootFixture.svelte';

interface ItemSpec {
  id: string;
  active?: boolean;
  disabledAttr?: boolean;
  ariaDisabled?: boolean;
  hidden?: boolean;
  group?: boolean;
  hostAfter?: boolean;
}

const threeColsGrid = gridNavigation({ cols: 3 });

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function makeItems(ids: string[]): ItemSpec[] {
  return ids.map((id) => ({ id }));
}

const gridItems = makeItems(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

describe('Composite', () => {
  afterEach(() => {
    cleanup();
  });

  describe('list', () => {
    it('does not add aria-orientation when orientation is set', () => {
      const { container } = render(CompositeRootFixture, {
        props: { orientation: 'horizontal', items: makeItems(['1', '2']) },
      });

      expect(container.firstElementChild as HTMLElement).not.toHaveAttribute('aria-orientation');
    });

    it('controlled mode', async () => {
      render(CompositeRootFixture, {
        props: { controlled: true, items: makeItems(['1', '2', '3']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const item3 = screen.getByTestId('3');

      item1.focus();
      expect(item1).toHaveAttribute('tabindex', '0');

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();

      fireEvent.keyDown(item3, { key: 'ArrowUp' });
      await flushMicrotasks();

      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowUp' });
      await flushMicrotasks();

      expect(item1).toHaveAttribute('tabindex', '0');
      expect(item1).toHaveFocus();
    });

    it('uncontrolled mode', async () => {
      render(CompositeRootFixture, {
        props: { items: makeItems(['1', '2', '3']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const item3 = screen.getByTestId('3');

      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();

      fireEvent.keyDown(item3, { key: 'ArrowUp' });
      await flushMicrotasks();

      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowUp' });
      await flushMicrotasks();

      expect(item1).toHaveAttribute('tabindex', '0');
      expect(item1).toHaveFocus();
    });

    it('uses an active item index as the initial highlighted index', async () => {
      const onHighlightedIndexChange = vi.fn();

      render(CompositeRootFixture, {
        props: {
          controlled: true,
          initialHighlightedIndex: 0,
          onHighlightedIndexChange,
          items: [{ id: 'zero' }, { id: 'one' }, { id: 'two', active: true }],
        },
      });
      await flushMicrotasks();

      expect(onHighlightedIndexChange).toHaveBeenCalledWith(2);
    });

    it('keeps native input behavior when the native target differs from the synthetic target', async () => {
      render(CompositeRootFixture, {
        props: {
          orientation: 'horizontal',
          items: [{ id: '1', hostAfter: true }, { id: '2' }],
        },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const host = screen.getByTestId('host');
      const input = document.createElement('input');

      input.type = 'text';
      input.value = 'abcd';
      input.setSelectionRange(2, 2);

      const focusEvent = new FocusEvent('focusin', { bubbles: true });
      Object.defineProperty(focusEvent, 'composedPath', {
        configurable: true,
        value: () => [input, host, host.parentElement!],
      });

      await fireEvent(host, focusEvent);

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(4);

      item1.focus();

      input.setSelectionRange(1, 1);

      const keyDownEvent = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(keyDownEvent, 'composedPath', {
        configurable: true,
        value: () => [input, host, host.parentElement!],
      });

      fireEvent(host, keyDownEvent);
      await flushMicrotasks();

      expect(item1).toHaveFocus();
      expect(item2).not.toHaveFocus();
    });

    it.each([
      { orientation: 'horizontal' as const, key: 'ArrowRight', prevented: true },
      { orientation: 'horizontal' as const, key: 'ArrowDown', prevented: false },
      { orientation: 'vertical' as const, key: 'ArrowDown', prevented: true },
      { orientation: 'vertical' as const, key: 'ArrowRight', prevented: false },
      { orientation: 'both' as const, key: 'ArrowRight', prevented: true },
      { orientation: 'both' as const, key: 'ArrowDown', prevented: true },
    ])(
      'sets default prevention to $prevented for $key with $orientation orientation',
      async ({ orientation, key, prevented }) => {
        render(CompositeRootFixture, {
          props: { orientation, items: makeItems(['1', '2']) },
        });
        await flushMicrotasks();

        const item1 = screen.getByTestId('1');
        item1.focus();

        const allowed = await fireEvent.keyDown(item1, { key });
        await flushMicrotasks();

        expect(allowed).toBe(!prevented);
      },
    );

    describe('Home and End keys', () => {
      it('Home key moves focus to the first item', async () => {
        render(CompositeRootFixture, {
          props: { enableHomeAndEndKeys: true, items: makeItems(['1', '2', '3']) },
        });
        await flushMicrotasks();

        const item1 = screen.getByTestId('1');
        const item3 = screen.getByTestId('3');

        item3.focus();
        fireEvent.keyDown(item3, { key: 'Home' });
        await flushMicrotasks();

        expect(item1).toHaveAttribute('tabindex', '0');
        expect(item1).toHaveFocus();
      });

      it('End key moves focus to the last item', async () => {
        render(CompositeRootFixture, {
          props: { enableHomeAndEndKeys: true, items: makeItems(['1', '2', '3']) },
        });
        await flushMicrotasks();

        const item1 = screen.getByTestId('1');
        const item3 = screen.getByTestId('3');

        item1.focus();
        fireEvent.keyDown(item1, { key: 'End' });
        await flushMicrotasks();

        expect(item3).toHaveAttribute('tabindex', '0');
        expect(item3).toHaveFocus();
      });
    });

    it('calls onLoop and uses its return value', async () => {
      const onLoop = vi.fn(
        (
          _event: KeyboardEvent,
          _prevIndex: number,
          _nextIndex: number,
          _elements: ReadonlyArray<HTMLElement>,
        ) => 1,
      );

      render(CompositeRootFixture, {
        props: { onLoop, items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('9').focus();
      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(onLoop).toHaveBeenCalledOnce();

      const [event, prevIndex, nextIndex, elements] = onLoop.mock.calls[0]!;
      expect(event.key).toBe('ArrowDown');
      expect(prevIndex).toBe(8);
      expect(nextIndex).toBe(0);
      expect(elements[8]).toBe(screen.getByTestId('9'));
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveFocus();
    });

    it('does not loop or call onLoop when loopFocus is disabled', async () => {
      const onLoop = vi.fn((_e: KeyboardEvent, _prev: number, next: number) => next);

      render(CompositeRootFixture, {
        props: { loopFocus: false, onLoop, items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('9').focus();
      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(onLoop).not.toHaveBeenCalled();
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('9')).toHaveFocus();
    });
  });

  describe('grid', () => {
    it('prevents default for grid navigation outside the configured orientation', async () => {
      render(CompositeRootFixture, {
        props: { grid: threeColsGrid, orientation: 'horizontal', items: gridItems },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      item1.focus();

      const allowed = await fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(allowed).toBe(false);
    });

    it('uniform 1x1 items', async () => {
      render(CompositeRootFixture, {
        props: { grid: threeColsGrid, enableHomeAndEndKeys: true, items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('1').focus();

      fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('4')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('5')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('5'), { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('8')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('8')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('8'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('7')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('7')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('7'), { key: 'ArrowUp' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('4')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('6')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('6')).toHaveFocus();

      screen.getByTestId('9').focus();
      await flushMicrotasks();
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'Home' });
      await flushMicrotasks();
      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');

      fireEvent.keyDown(screen.getByTestId('1'), { key: 'End' });
      await flushMicrotasks();
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
    });

    it('calls onLoop while navigating through grid cells', async () => {
      const onLoop = vi.fn(
        (
          _event: KeyboardEvent,
          _prevIndex: number,
          _nextIndex: number,
          _elements: ReadonlyArray<HTMLElement>,
        ) => 4,
      );

      render(CompositeRootFixture, {
        props: { grid: threeColsGrid, onLoop, items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('6').focus();
      fireEvent.keyDown(screen.getByTestId('6'), { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(onLoop).toHaveBeenCalledOnce();

      const [event, prevIndex, nextIndex, elements] = onLoop.mock.calls[0]!;
      expect(event.key).toBe('ArrowRight');
      expect(prevIndex).toBe(5);
      expect(nextIndex).toBe(3);
      expect(elements[5]).toBe(screen.getByTestId('6'));
      expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('5')).toHaveFocus();
    });

    it('calls onLoop when looping vertically between rows', async () => {
      const onLoop = vi.fn((_e: KeyboardEvent, _prev: number, next: number) => next);

      render(CompositeRootFixture, {
        props: { grid: threeColsGrid, onLoop, items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('9').focus();

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(onLoop).toHaveBeenCalledTimes(1);
      const [downEvent, downPrevIndex, downNextIndex] = onLoop.mock.calls[0]!;
      expect(downEvent.key).toBe('ArrowDown');
      expect(downPrevIndex).toBe(8);
      expect(downNextIndex).toBe(2);
      expect(screen.getByTestId('3')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('3'), { key: 'ArrowUp' });
      await flushMicrotasks();

      expect(onLoop).toHaveBeenCalledTimes(2);
      const [upEvent, upPrevIndex, upNextIndex] = onLoop.mock.calls[1]!;
      expect(upEvent.key).toBe('ArrowUp');
      expect(upPrevIndex).toBe(2);
      expect(upNextIndex).toBe(8);
      expect(screen.getByTestId('9')).toHaveFocus();
    });

    it('stays on the current item when onLoop returns prevIndex', async () => {
      const onLoop = vi.fn((_e: KeyboardEvent, prev: number) => prev);

      render(CompositeRootFixture, {
        props: {
          grid: threeColsGrid,
          orientation: 'horizontal',
          onLoop,
          items: gridItems,
        },
      });
      await flushMicrotasks();

      screen.getByTestId('9').focus();

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(onLoop).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('9')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(onLoop).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('9')).toHaveFocus();
    });

    it('does not loop or call onLoop when loopFocus is disabled', async () => {
      const onLoop = vi.fn((_e: KeyboardEvent, _prev: number, next: number) => next);

      render(CompositeRootFixture, {
        props: { grid: threeColsGrid, loopFocus: false, onLoop, items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('9').focus();

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('9')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowRight' });
      await flushMicrotasks();

      expect(onLoop).not.toHaveBeenCalled();
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('9')).toHaveFocus();
    });

    it('skips disabled indices', async () => {
      render(CompositeRootFixture, {
        props: { grid: threeColsGrid, disabledIndices: [4], items: gridItems },
      });
      await flushMicrotasks();

      screen.getByTestId('2').focus();
      fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(screen.getByTestId('8')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('8')).toHaveFocus();
    });

    it('packs items into earlier gaps when dense', async () => {
      render(CompositeRootFixture, {
        props: {
          grid: gridNavigation({
            cols: 2,
            dense: true,
            itemSizes: [
              { width: 1, height: 1 },
              { width: 2, height: 1 },
              { width: 1, height: 1 },
            ],
          }),
          items: makeItems(['1', '2', '3']),
        },
      });
      await flushMicrotasks();

      screen.getByTestId('1').focus();

      fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('3')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('3'), { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveFocus();
    });
  });

  describe('prop: disabledIndices', () => {
    it('moves the initial tab stop to the first enabled item when the default item is disabled', async () => {
      render(CompositeRootFixture, {
        props: { disabledIndices: [0], items: makeItems(['1', '2', '3']) },
      });
      await flushMicrotasks();

      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '-1');
    });

    it('keeps the initial tab stop when all items are disabled', async () => {
      render(CompositeRootFixture, {
        props: { disabledIndices: [0, 1], items: makeItems(['1', '2']) },
      });
      await flushMicrotasks();

      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
    });

    it('disables navigating item when their index is included', async () => {
      render(CompositeRootFixture, {
        props: { controlled: true, disabledIndices: [1], items: makeItems(['1', '2', '3']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item3 = screen.getByTestId('3');

      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();

      fireEvent.keyDown(item3, { key: 'ArrowUp' });
      await flushMicrotasks();
      expect(item1).toHaveAttribute('tabindex', '0');
      expect(item1).toHaveFocus();
    });

    it('allows navigating items disabled in the DOM when their index is excluded', async () => {
      render(CompositeRootFixture, {
        props: {
          controlled: true,
          disabledIndices: [],
          items: [
            { id: '1', disabledAttr: true },
            { id: '2', disabledAttr: true },
            { id: '3', disabledAttr: true },
          ],
        },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const item3 = screen.getByTestId('3');

      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();

      fireEvent.keyDown(item3, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(item1).toHaveAttribute('tabindex', '0');
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowUp' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();
    });
  });

  describe('item removal', () => {
    it('keeps the tab stop on the highlighted item when an earlier item is removed', async () => {
      const { rerender } = render(CompositeRootFixture, {
        props: { items: makeItems(['1', '2', '3', '4']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();

      fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowDown' });
      await flushMicrotasks();

      const item3 = screen.getByTestId('3');
      expect(item3).toHaveAttribute('tabindex', '0');

      await rerender({ items: makeItems(['2', '3', '4']) });
      await flushMicrotasks();

      expect(item3).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '-1');

      fireEvent.keyDown(item3, { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(screen.getByTestId('4')).toHaveFocus();
    });

    it('moves the tab stop back into range when the highlighted item is removed', async () => {
      const { rerender } = render(CompositeRootFixture, {
        props: { items: makeItems(['1', '2', '3']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();
      fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowDown' });
      await flushMicrotasks();

      expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');

      await rerender({ items: makeItems(['1', '2']) });
      await flushMicrotasks();

      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
    });

    it('moves the tab stop to the active item when the highlighted item is removed', async () => {
      const { rerender } = render(CompositeRootFixture, {
        props: {
          items: [{ id: '1' }, { id: '2' }, { id: '3', active: true }, { id: '4' }],
        },
      });
      await flushMicrotasks();

      const item3 = screen.getByTestId('3');
      expect(item3).toHaveAttribute('tabindex', '0');

      item3.focus();
      fireEvent.keyDown(item3, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');

      await rerender({
        items: [{ id: '1' }, { id: '2' }, { id: '3', active: true }],
      });
      await flushMicrotasks();

      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '-1');
      expect(item3).toHaveAttribute('tabindex', '0');
    });

    it('skips items that cannot hold the tab stop', async () => {
      const { rerender } = render(CompositeRootFixture, {
        props: {
          items: [
            { id: '1', hidden: true },
            { id: '2', ariaDisabled: true },
            { id: '3' },
            { id: '4' },
          ],
        },
      });
      await flushMicrotasks();

      const item3 = screen.getByTestId('3');
      expect(item3).toHaveAttribute('tabindex', '0');

      item3.focus();
      fireEvent.keyDown(item3, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');

      await rerender({
        items: [{ id: '1', hidden: true }, { id: '2', ariaDisabled: true }, { id: '3' }],
      });
      await flushMicrotasks();

      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
      expect(item3).toHaveAttribute('tabindex', '0');
    });

    it('keeps the tab stop in range when no item can hold it', async () => {
      const { rerender } = render(CompositeRootFixture, {
        props: {
          items: [{ id: '1', ariaDisabled: true }, { id: '2', ariaDisabled: true }, { id: '3' }],
        },
      });
      await flushMicrotasks();

      expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');

      await rerender({
        items: [
          { id: '1', ariaDisabled: true },
          { id: '2', ariaDisabled: true },
        ],
      });
      await flushMicrotasks();

      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('prop: modifierKeys', () => {
    it('prevents arrow key navigation when any modifier key is pressed by default', async () => {
      render(CompositeRootFixture, {
        props: { items: makeItems(['1', '2']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      item1.focus();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', ctrlKey: true });
      await flushMicrotasks();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', altKey: true });
      await flushMicrotasks();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', metaKey: true });
      await flushMicrotasks();
      expect(item1).toHaveFocus();
    });

    it('specifies allowed modifier keys that do not prevent arrow key navigation when pressed', async () => {
      render(CompositeRootFixture, {
        props: { modifierKeys: ['Alt', 'Meta'], items: makeItems(['1', '2', '3']) },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const item3 = screen.getByTestId('3');

      item1.focus();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', shiftKey: true });
      await flushMicrotasks();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', ctrlKey: true });
      await flushMicrotasks();
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown', altKey: true });
      await flushMicrotasks();
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowDown', metaKey: true });
      await flushMicrotasks();
      expect(item3).toHaveFocus();
    });
  });
});
