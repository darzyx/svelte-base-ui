import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { platform } from '../../utils/platform/index.js';
import ListNavigationBasicHost from './__fixtures__/ListNavigationBasicHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await tick();
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('createListNavigation (browser)', () => {
  describe('prop: focusItemOnHover', () => {
    it('cancels pending item focus when the pointer leaves before focus lands', async () => {
      const frameCallbacks = new Map<number, FrameRequestCallback>();
      let frameId = 0;
      const requestAnimationFrameSpy = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((callback) => {
          frameId += 1;
          frameCallbacks.set(frameId, callback);
          return frameId;
        });
      const cancelAnimationFrameSpy = vi
        .spyOn(window, 'cancelAnimationFrame')
        .mockImplementation((id) => {
          frameCallbacks.delete(id);
        });
      const spy = vi.fn();

      try {
        render(ListNavigationBasicHost, {
          props: { focusItemOnOpen: true, onNavigate: (index: number | null) => spy(index) },
        });

        await fireEvent.click(screen.getByRole('button'));
        await flushMicrotasks();

        const menu = screen.getByRole('menu');
        const item = screen.getByTestId('item-0');

        expect(item).toHaveAttribute('aria-selected', 'true');
        expect(item).not.toHaveFocus();

        await fireEvent.pointerLeave(item, {
          pointerType: 'mouse',
          relatedTarget: document.body,
        });

        const callbacks = Array.from(frameCallbacks.values());
        frameCallbacks.clear();
        callbacks.forEach((callback) => callback(performance.now()));
        await flushMicrotasks();

        expect(item).not.toHaveFocus();
        expect(menu).not.toHaveFocus();
        await waitFor(() => {
          expect(item).toHaveAttribute('aria-selected', 'false');
        });
        expect(spy).toHaveBeenLastCalledWith(null);
      } finally {
        requestAnimationFrameSpy.mockRestore();
        cancelAnimationFrameSpy.mockRestore();
      }
    });
  });

  describe.skipIf(!platform.engine.webkit)('WebKit stationary pointer', () => {
    it('ignores stationary mousemove events fired when the list scrolls beneath the pointer', async () => {
      render(ListNavigationBasicHost);

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      // WebKit fires a `mousemove` event with zero movement deltas on the item
      // that moves under the stationary pointer during a keyboard-driven scroll.
      await fireEvent.mouseMove(screen.getByTestId('item-1'));
      expect(screen.getByTestId('item-0')).toHaveFocus();
      expect(screen.getByTestId('item-1')).toHaveAttribute('aria-selected', 'false');

      // An actual pointer movement still moves the highlight.
      await fireEvent.mouseMove(screen.getByTestId('item-1'), { movementX: 10, movementY: 10 });
      await waitFor(() => {
        expect(screen.getByTestId('item-1')).toHaveFocus();
      });
      expect(screen.getByTestId('item-1')).toHaveAttribute('aria-selected', 'true');
    });

    it('keeps keyboard modality when a stationary pointermove fires on the floating element', async () => {
      render(ListNavigationBasicHost);

      await fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });
      await waitFor(() => {
        expect(screen.getByTestId('item-0')).toHaveFocus();
      });

      // The stationary sequence bubbles a `pointermove` through the floating
      // element before the item receives the `mousemove`.
      await fireEvent.pointerMove(screen.getByRole('menu'), { pointerType: 'mouse' });
      await fireEvent.mouseMove(screen.getByTestId('item-1'));
      expect(screen.getByTestId('item-0')).toHaveFocus();

      // Scrolling can also move the active item out from under the pointer. This
      // must not reset the keyboard highlight as though the pointer had left it.
      await fireEvent.pointerLeave(screen.getByTestId('item-0'), {
        pointerType: 'mouse',
        relatedTarget: screen.getByRole('menu'),
      });
      expect(screen.getByTestId('item-0')).toHaveAttribute('aria-selected', 'true');
    });
  });
});
