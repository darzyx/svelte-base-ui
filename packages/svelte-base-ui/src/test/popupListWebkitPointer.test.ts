import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import PopupListWebkitPointerHost from './__fixtures__/PopupListWebkitPointerHost.svelte';

vi.mock('../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../utils/platform/index.js')>(
    '../utils/platform/index.js',
  );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      engine: { ...actual.platform.engine, webkit: true },
    },
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function openWithKeyboard(
  kind: 'menu' | 'menu-variants' | 'select' | 'combobox',
): Promise<void> {
  if (kind === 'menu' || kind === 'menu-variants') {
    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();
    await fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  } else {
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    await fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  }
  await tick();
  await waitFor(() => {
    expect(screen.getByTestId('item-0')).toHaveAttribute('data-highlighted');
  });
}

describe.each(['menu', 'select', 'combobox'] as const)(
  'WebKit stationary pointer guard (#4002) — %s',
  (kind) => {
    it('ignores stationary mousemove events fired when the list scrolls beneath the pointer', async () => {
      render(PopupListWebkitPointerHost, { kind });

      await openWithKeyboard(kind);

      const item0 = screen.getByTestId('item-0');
      const item1 = screen.getByTestId('item-1');

      // WebKit fires zero-delta mousemove events when a list scrolls under a resting pointer.
      await fireEvent.mouseMove(item1, { movementX: 0, movementY: 0 });
      await tick();

      expect(item0).toHaveAttribute('data-highlighted');
      expect(item1).not.toHaveAttribute('data-highlighted');

      // Real pointer movement still moves the highlight.
      await fireEvent.mouseMove(item1, { movementX: 10, movementY: 10 });
      await waitFor(() => {
        expect(item1).toHaveAttribute('data-highlighted');
      });
      expect(item0).not.toHaveAttribute('data-highlighted');
    });

    it('keeps keyboard modality when a stationary pointermove fires on the popup', async () => {
      render(PopupListWebkitPointerHost, { kind });

      await openWithKeyboard(kind);

      const popup = screen.getByTestId('popup');
      const item0 = screen.getByTestId('item-0');
      const item1 = screen.getByTestId('item-1');

      // Stationary sequence bubbles pointermove through the popup before item mousemove.
      await fireEvent.pointerMove(popup, { pointerType: 'mouse', movementX: 0, movementY: 0 });
      await fireEvent.mouseMove(item1, { movementX: 0, movementY: 0 });
      await tick();

      expect(item0).toHaveAttribute('data-highlighted');
      expect(item1).not.toHaveAttribute('data-highlighted');

      // Scrolling the active item out from under the pointer must not clear the keyboard highlight.
      await fireEvent.pointerLeave(item0, {
        pointerType: 'mouse',
        relatedTarget: popup,
      });
      await fireEvent.pointerLeave(popup, {
        pointerType: 'mouse',
        relatedTarget: document.body,
      });
      await tick();

      expect(item0).toHaveAttribute('data-highlighted');
    });
  },
);

describe('WebKit stationary pointer guard (#4002) — menu item variants', () => {
  it.each(['checkbox-item', 'radio-item', 'link-item', 'submenu-trigger'] as const)(
    'ignores stationary mousemove and allows real mousemove on %s',
    async (testId) => {
      render(PopupListWebkitPointerHost, { kind: 'menu-variants' });
      await openWithKeyboard('menu-variants');

      const item0 = screen.getByTestId('item-0');
      const target = screen.getByTestId(testId);

      await fireEvent.mouseMove(target, { movementX: 0, movementY: 0 });
      await tick();
      expect(item0).toHaveAttribute('data-highlighted');
      expect(target).not.toHaveAttribute('data-highlighted');

      await fireEvent.mouseMove(target, { movementX: 10, movementY: 10 });
      await waitFor(() => {
        expect(target).toHaveAttribute('data-highlighted');
      });
      expect(item0).not.toHaveAttribute('data-highlighted');
    },
  );
});
