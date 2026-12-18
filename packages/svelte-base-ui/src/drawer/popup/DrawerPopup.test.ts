import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Drawer } from '../index.js';
import { clearLoggedMessages } from '../../utils/log.js';
import { describeConformance } from '../../test/describeConformance.js';
import DrawerPopupWrapper from './__fixtures__/DrawerPopupWrapper.svelte';
import DrawerPopupHost from './__fixtures__/DrawerPopupHost.svelte';
import DrawerPopupKeyAndIdHost from './__fixtures__/DrawerPopupKeyAndIdHost.svelte';

describe('<Drawer.Popup />', () => {
  describeConformance(Drawer.Popup, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: DrawerPopupWrapper,
    skipHydration: true,
  }));

  it('warns in development when not rendered within a viewport', async () => {
    clearLoggedMessages();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      render(DrawerPopupHost, { mode: 'no-viewport' });

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Base UI: <Drawer.Popup> expected to be rendered within <Drawer.Viewport>. ' +
            'Omitting the viewport disables drawer swipe handling and touch scroll locking. ' +
            'Wrap <Drawer.Popup> in <Drawer.Viewport>.',
        );
      });
    } finally {
      consoleErrorSpy.mockRestore();
      clearLoggedMessages();
    }
  });

  it('defaults initial focus to the popup element', async () => {
    render(DrawerPopupHost, { mode: 'default-focus' });

    screen.getByRole('button', { name: 'Open' }).click();
    await tick();

    await waitFor(() => {
      expect(screen.getByTestId('popup')).toHaveFocus();
    });
    expect(screen.getByTestId('popup-input')).not.toHaveFocus();
  });

  it('leaves focus on the trigger when initial focus is disabled', async () => {
    render(DrawerPopupHost, { mode: 'initial-focus-false' });

    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();
    await fireEvent.click(trigger);
    await tick();

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeVisible();
    });
    expect(trigger).toHaveFocus();
  });

  describe('prop: id', () => {
    it('sets a custom id that the trigger controls', async () => {
      const user = userEvent.setup();
      render(DrawerPopupKeyAndIdHost, { scenario: 'custom-id' });

      const trigger = screen.getByRole('button', { name: 'Open' });
      await user.click(trigger);

      expect(await screen.findByRole('dialog')).toHaveAttribute('id', 'custom-popup');
      expect(trigger).toHaveAttribute('aria-controls', 'custom-popup');
    });

    it('keeps the generated id when undefined', async () => {
      const user = userEvent.setup();
      render(DrawerPopupKeyAndIdHost, { scenario: 'undefined-id' });

      const trigger = screen.getByRole('button', { name: 'Open' });
      await user.click(trigger);

      const popup = await screen.findByRole('dialog');
      expect(popup.id).not.toBe('');
      expect(trigger).toHaveAttribute('aria-controls', popup.id);
    });
  });

  describe('composite key propagation', () => {
    let receivedKeys: string[];
    function recordKey(event: KeyboardEvent) {
      receivedKeys.push(event.key);
    }

    beforeEach(() => {
      receivedKeys = [];
      document.addEventListener('keydown', recordKey);
    });

    afterEach(() => {
      document.removeEventListener('keydown', recordKey);
    });

    it.each([
      { name: 'standalone', scenario: 'keys-standalone' as const },
      { name: 'under a Menu.Root with no open menu', scenario: 'keys-under-menu-root' as const },
    ])('lets document listeners receive navigation keys when $name', async ({ scenario }) => {
      const user = userEvent.setup();
      render(DrawerPopupKeyAndIdHost, { scenario });

      const editor = screen.getByRole('textbox', { name: 'Editor' });
      await user.click(editor);
      expect(editor).toHaveFocus();

      await user.keyboard('[ArrowUp][ArrowDown][ArrowLeft][ArrowRight][Home][End]');
      expect(receivedKeys).toEqual([
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Home',
        'End',
      ]);
    });

    it.each([
      { name: 'outside', insideToolbar: false, expectedKeys: ['ArrowRight', 'a'] },
      { name: 'inside', insideToolbar: true, expectedKeys: ['a'] },
    ])(
      'keeps focus in a popup portaled $name the toolbar',
      async ({ insideToolbar, expectedKeys }) => {
        const user = userEvent.setup();
        render(DrawerPopupKeyAndIdHost, { scenario: 'keys-toolbar', insideToolbar });

        await user.click(screen.getByRole('button', { name: 'Open' }));
        const editor = screen.getByRole('textbox', { name: 'Editor' });
        await user.click(editor);
        expect(editor).toHaveFocus();
        expect(screen.getByRole('toolbar').contains(editor)).toBe(insideToolbar);

        await user.keyboard('[ArrowRight]a');
        expect(editor).toHaveFocus();
        expect(receivedKeys).toEqual(expectedKeys);
      },
    );

    it('keeps the parent submenu open when ArrowLeft is pressed in the popup', async () => {
      const user = userEvent.setup();
      render(DrawerPopupKeyAndIdHost, { scenario: 'keys-submenu' });

      const submenuTrigger = screen.getByRole('menuitem', { name: 'More' });
      const editor = screen.getByRole('textbox', { name: 'Editor' });
      await user.click(editor);
      expect(editor).toHaveFocus();
      expect(submenuTrigger).toHaveAttribute('aria-expanded', 'true');

      await user.keyboard('[ArrowLeft]');
      expect(submenuTrigger).toHaveAttribute('aria-expanded', 'true');
      expect(editor).toHaveFocus();
    });
  });

  it('applies a negative snap point offset to upward drawers', async () => {
    render(DrawerPopupHost, { mode: 'upward-snap' });

    await waitFor(() => {
      expect(screen.getByTestId('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe(
        '-200px',
      );
    });
    expect(screen.getByTestId('popup')).toHaveAttribute('data-swipe-direction', 'up');
  });

  it('keeps the last measured popup height while nested content stretches it', async () => {
    const resizeCallbacks: ResizeObserverCallback[] = [];
    const OriginalResizeObserver = globalThis.ResizeObserver;
    let popupHeight = 100;

    globalThis.ResizeObserver = class ResizeObserverStub {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback);
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    };

    try {
      render(DrawerPopupHost, {
        mode: 'nested-stretch',
        getPopupHeight: () => popupHeight,
      });

      await waitFor(() => {
        expect(screen.getByTestId('popup-height').textContent).toBe('100');
      });

      await fireEvent.click(screen.getByRole('button', { name: 'Report nested height' }));
      await tick();
      popupHeight = 150;
      resizeCallbacks.forEach((callback) => callback([], {} as ResizeObserver));
      await tick();

      expect(screen.getByTestId('popup-height').textContent).toBe('100');
    } finally {
      globalThis.ResizeObserver = OriginalResizeObserver;
    }
  });

  it('does not throw when a popup render function produces no element', () => {
    expect(() => render(DrawerPopupHost, { mode: 'empty-render' })).not.toThrow();
  });

  it('ignores a queued measurement after the popup unmounts', async () => {
    const resizeCallbacks: ResizeObserverCallback[] = [];
    const OriginalResizeObserver = globalThis.ResizeObserver;

    globalThis.ResizeObserver = class ResizeObserverStub {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback);
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    };

    try {
      const { rerender } = render(DrawerPopupHost, {
        mode: 'unmount-resize',
        showPopup: true,
      });
      expect(screen.getByTestId('popup')).toBeVisible();
      const callbacks = resizeCallbacks.slice();

      await rerender({ mode: 'unmount-resize', showPopup: false });
      await tick();
      expect(screen.queryByTestId('popup')).toBe(null);

      expect(() => {
        callbacks.forEach((callback) => callback([], {} as ResizeObserver));
      }).not.toThrow();
    } finally {
      globalThis.ResizeObserver = OriginalResizeObserver;
    }
  });

  it('reports nested presence and frontmost height before passive effects', async () => {
    let passiveEffectFlushed = false;
    let heightReportedBeforePassiveEffect: boolean | null = null;
    let presenceReportedBeforePassiveEffect: boolean | null = null;

    const { rerender } = render(DrawerPopupHost, {
      mode: 'before-passive',
      childOpen: false,
      onPassiveEffect(open: boolean) {
        if (open) {
          passiveEffectFlushed = true;
        }
      },
      onFrontmostHeight(height: number) {
        if (height > 0 && heightReportedBeforePassiveEffect === null) {
          heightReportedBeforePassiveEffect = !passiveEffectFlushed;
        }
      },
      onNestedPresence(present: boolean) {
        if (present && presenceReportedBeforePassiveEffect === null) {
          presenceReportedBeforePassiveEffect = !passiveEffectFlushed;
        }
      },
    });
    await tick();

    await rerender({
      mode: 'before-passive',
      childOpen: true,
      onPassiveEffect(open: boolean) {
        if (open) {
          passiveEffectFlushed = true;
        }
      },
      onFrontmostHeight(height: number) {
        if (height > 0 && heightReportedBeforePassiveEffect === null) {
          heightReportedBeforePassiveEffect = !passiveEffectFlushed;
        }
      },
      onNestedPresence(present: boolean) {
        if (present && presenceReportedBeforePassiveEffect === null) {
          presenceReportedBeforePassiveEffect = !passiveEffectFlushed;
        }
      },
    });
    await tick();

    expect(heightReportedBeforePassiveEffect).toBe(true);
    expect(presenceReportedBeforePassiveEffect).toBe(true);
    const parentPopup = screen.getByTestId('parent-popup');
    expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
    expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
    expect(parentPopup.style.getPropertyValue('--drawer-frontmost-height')).toBe('100px');
  });

  it('keeps the parent nested state when a closed handle-backed nested drawer mounts', async () => {
    const handle = Drawer.createHandle();

    render(DrawerPopupHost, { mode: 'closed-handle-sibling', handle });

    const parentPopup = screen.getByTestId('parent-popup');
    await waitFor(() => {
      expect(parentPopup).toHaveAttribute('data-nested-drawer-open');
    });
    expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
  });

  it('does not treat dialogs inside nested drawers as nested drawers', async () => {
    render(DrawerPopupHost, { mode: 'dialog-inside-nested' });

    const parentPopup = screen.getByTestId('parent-popup');
    const childPopup = screen.getByTestId('child-popup');
    const observedNestedDrawerCounts = [parentPopup.style.getPropertyValue('--nested-drawers')];

    const observer = new MutationObserver(() => {
      observedNestedDrawerCounts.push(parentPopup.style.getPropertyValue('--nested-drawers'));
    });

    observer.observe(parentPopup, {
      attributeFilter: ['style'],
      attributes: true,
    });

    await waitFor(() => {
      expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
    });
    expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
    expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

    screen.getByRole('button', { name: 'Open dialog' }).click();
    await tick();

    await waitFor(() => {
      expect(screen.getByTestId('dialog-popup')).toBeVisible();
    });
    await waitFor(() => {
      expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
    });
    expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
    expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

    observer.disconnect();

    expect(observedNestedDrawerCounts).not.toContain('2');
  });

  it('does not treat alert dialogs inside nested drawers as nested drawers', async () => {
    render(DrawerPopupHost, { mode: 'alert-dialog-inside-nested' });

    const parentPopup = screen.getByTestId('parent-popup');
    const childPopup = screen.getByTestId('child-popup');
    const observedNestedDrawerCounts = [parentPopup.style.getPropertyValue('--nested-drawers')];

    const observer = new MutationObserver(() => {
      observedNestedDrawerCounts.push(parentPopup.style.getPropertyValue('--nested-drawers'));
    });

    observer.observe(parentPopup, {
      attributeFilter: ['style'],
      attributes: true,
    });

    await waitFor(() => {
      expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
    });
    expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
    expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

    screen.getByRole('button', { name: 'Open alert dialog' }).click();
    await tick();

    await waitFor(() => {
      expect(screen.getByTestId('alert-dialog-popup')).toBeVisible();
    });
    await waitFor(() => {
      expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
    });
    expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
    expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

    observer.disconnect();

    expect(observedNestedDrawerCounts).not.toContain('2');
  });

  it('clears parent nested drawer state as soon as a nested drawer closes', async () => {
    render(DrawerPopupHost, { mode: 'close-clears-nested' });

    const parentPopup = screen.getByTestId('parent-popup');
    const childPopup = screen.getByTestId('child-popup');

    expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
    expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');

    screen.getByRole('button', { name: 'Open nested drawer' }).click();
    await tick();

    await waitFor(() => {
      expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
    });
    expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');

    screen.getByRole('button', { name: 'Close nested drawer' }).click();
    await tick();

    expect(childPopup).toBeInTheDocument();
    expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
    expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
  });
});
