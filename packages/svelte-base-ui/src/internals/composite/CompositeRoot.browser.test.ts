import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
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

describe('Composite (browser)', () => {
  afterEach(() => {
    cleanup();
  });

  it('updates the order of items', async () => {
    const { rerender } = render(CompositeRootFixture, {
      props: { items: makeItems(['1', '2', '3']) },
    });
    await rerender({ items: makeItems(['1', '3', '2']) });

    const item1 = screen.getByTestId('1');
    const item3 = screen.getByTestId('3');

    await waitFor(() => {
      expect(item1).toHaveAttribute('tabindex', '0');
    });

    item1.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(item3).toHaveFocus();
  });

  it('updates the order of items when their containers are reordered', async () => {
    const { rerender } = render(CompositeRootFixture, {
      props: {
        items: [
          { id: 'a', group: true },
          { id: 'b', group: true },
          { id: 'c', group: true },
        ],
      },
    });
    await rerender({
      items: [
        { id: 'b', group: true },
        { id: 'a', group: true },
        { id: 'c', group: true },
      ],
    });

    const itemA = screen.getByTestId('a');
    const itemB = screen.getByTestId('b');

    await waitFor(() => {
      expect(itemB).toHaveAttribute('tabindex', '0');
    });

    itemB.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(itemA).toHaveFocus();
  });

  describe('list rtl', () => {
    it('horizontal orientation', async () => {
      render(CompositeRootFixture, {
        props: {
          direction: 'rtl',
          orientation: 'horizontal',
          items: makeItems(['1', '2', '3']),
        },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const item3 = screen.getByTestId('3');

      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();

      fireEvent.keyDown(item1, { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();

      fireEvent.keyDown(item3, { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(item1).toHaveAttribute('tabindex', '0');
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();
    });

    it('both horizontal and vertical orientation', async () => {
      render(CompositeRootFixture, {
        props: {
          direction: 'rtl',
          orientation: 'both',
          items: makeItems(['1', '2', '3']),
        },
      });
      await flushMicrotasks();

      const item1 = screen.getByTestId('1');
      const item2 = screen.getByTestId('2');
      const item3 = screen.getByTestId('3');

      item1.focus();

      fireEvent.keyDown(item1, { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();

      fireEvent.keyDown(item3, { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(item1).toHaveAttribute('tabindex', '0');
      expect(item1).toHaveFocus();

      fireEvent.keyDown(item1, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(item2).toHaveAttribute('tabindex', '0');
      expect(item2).toHaveFocus();

      fireEvent.keyDown(item2, { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(item3).toHaveAttribute('tabindex', '0');
      expect(item3).toHaveFocus();
    });
  });

  describe('grid rtl', () => {
    it('horizontal orientation', async () => {
      render(CompositeRootFixture, {
        props: {
          direction: 'rtl',
          grid: threeColsGrid,
          orientation: 'horizontal',
          enableHomeAndEndKeys: true,
          items: gridItems,
        },
      });
      await flushMicrotasks();

      screen.getByTestId('1').focus();

      fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('2')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('3')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('3'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('4')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('5')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('5'), { key: 'Home' });
      await flushMicrotasks();
      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');

      fireEvent.keyDown(screen.getByTestId('1'), { key: 'End' });
      await flushMicrotasks();
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
    });

    it('both horizontal and vertical orientation', async () => {
      render(CompositeRootFixture, {
        props: {
          direction: 'rtl',
          grid: threeColsGrid,
          orientation: 'both',
          enableHomeAndEndKeys: true,
          items: gridItems,
        },
      });
      await flushMicrotasks();

      screen.getByTestId('1').focus();

      fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('4')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('5')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('5'), { key: 'ArrowDown' });
      await flushMicrotasks();
      expect(screen.getByTestId('8')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('8')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('8'), { key: 'ArrowRight' });
      await flushMicrotasks();
      expect(screen.getByTestId('7')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('7')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('7'), { key: 'ArrowUp' });
      await flushMicrotasks();
      expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('4')).toHaveFocus();

      fireEvent.keyDown(screen.getByTestId('4'), { key: 'End' });
      await flushMicrotasks();
      expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');

      fireEvent.keyDown(screen.getByTestId('9'), { key: 'Home' });
      await flushMicrotasks();
      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
    });

    it('uses the forward edge when navigating from a spanning item', async () => {
      render(CompositeRootFixture, {
        props: {
          direction: 'rtl',
          grid: gridNavigation({
            cols: 3,
            itemSizes: [
              { width: 1, height: 1 },
              { width: 2, height: 1 },
              { width: 1, height: 1 },
            ],
          }),
          orientation: 'both',
          items: makeItems(['1', '2', '3']),
        },
      });
      await flushMicrotasks();

      screen.getByTestId('2').focus();

      fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowLeft' });
      await flushMicrotasks();
      expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
      expect(screen.getByTestId('1')).toHaveFocus();
    });
  });
});
