import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { REASONS } from '../../internals/reasons.js';
import ContextMenuRootHost from '../__fixtures__/ContextMenuRootHost.svelte';

vi.mock('../../utils/platform/index.js', async () => {
  const actual = await vi.importActual<typeof import('../../utils/platform/index.js')>(
    '../../utils/platform/index.js',
  );

  return {
    ...actual,
    platform: {
      ...actual.platform,
      os: { ...actual.platform.os, mac: true, apple: true },
    },
  };
});

describe('<ContextMenu.Root />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describe('interactions', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    it('closes nested submenus when releasing the context menu pointer over an item', async () => {
      const rootOnOpenChange = vi.fn();
      const submenuOnOpenChange = vi.fn();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(ContextMenuRootHost, {
        props: {
          scenario: 'submenu-release',
          onOpenChange: rootOnOpenChange,
          submenuOnOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');

      await fireEvent.contextMenu(trigger, { clientX: 10, clientY: 10, button: 2 });
      await tick();

      await screen.findByTestId('context-root-popup');

      const submenuTrigger = screen.getByTestId('context-submenu-trigger');
      await user.hover(submenuTrigger);

      await screen.findByTestId('context-submenu-popup');

      const submenuItem = screen.getByTestId('context-submenu-item');
      await fireEvent.mouseUp(submenuItem, { button: 2 });
      await tick();

      await waitFor(() => {
        expect(screen.queryByTestId('context-submenu-popup')).toBe(null);
      });

      await waitFor(() => {
        expect(screen.queryByTestId('context-root-popup')).toBe(null);
      });

      expect(submenuOnOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(submenuOnOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
      expect(rootOnOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(rootOnOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
    });

    it('does not activate a submenu trigger when releasing the context menu pointer over it', async () => {
      const submenuOnOpenChange = vi.fn();

      render(ContextMenuRootHost, {
        props: {
          scenario: 'submenu-no-activate',
          submenuOnOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');
      await fireEvent.contextMenu(trigger, { clientX: 20, clientY: 20, button: 2 });
      await screen.findByTestId('context-root-popup');

      await fireEvent.pointerMove(document.body, { clientX: 24, clientY: 24 });
      await fireEvent.mouseUp(screen.getByTestId('context-submenu-trigger'), {
        button: 2,
        clientX: 24,
        clientY: 24,
      });
      await tick();

      expect(screen.queryByTestId('context-submenu-popup')).toBe(null);
      expect(submenuOnOpenChange).not.toHaveBeenCalled();
    });

    it('ignores mouseup directly under the cursor when the context menu spawns there', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuRootHost, {
        props: {
          scenario: 'basic',
          alignOffset: 0,
          onOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');

      await fireEvent.contextMenu(trigger, { clientX: 12, clientY: 12, button: 2 });

      await screen.findByTestId('context-popup');
      const item = screen.getByTestId('context-item');

      await fireEvent.mouseUp(item, { button: 2, clientX: 12, clientY: 12 });

      await waitFor(() => {
        expect(screen.queryByTestId('context-popup')).not.toBe(null);
      });

      expect(onOpenChange.mock.calls.length).toBe(1);
    });

    it('ignores mouseup directly under the cursor when alignOffset is negative', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuRootHost, {
        props: {
          scenario: 'basic',
          alignOffset: -5,
          onOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');

      await fireEvent.contextMenu(trigger, { clientX: 18, clientY: 18, button: 2 });

      await screen.findByTestId('context-popup');
      const item = screen.getByTestId('context-item');

      await fireEvent.mouseUp(item, { button: 2, clientX: 18, clientY: 18 });

      await waitFor(() => {
        expect(screen.queryByTestId('context-popup')).not.toBe(null);
      });

      expect(onOpenChange.mock.calls.length).toBe(1);
    });

    it('allows mouseup after leaving the initial cursor point', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuRootHost, {
        props: {
          scenario: 'basic',
          alignOffset: 0,
          onOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');

      await fireEvent.contextMenu(trigger, { clientX: 20, clientY: 20, button: 2 });

      await screen.findByTestId('context-popup');
      const item = screen.getByTestId('context-item');

      await fireEvent.pointerMove(document.body, { clientX: 24, clientY: 24 });
      await fireEvent.mouseUp(item, { button: 2, clientX: 24, clientY: 24 });

      await waitFor(() => {
        expect(screen.queryByTestId('context-popup')).toBe(null);
      });

      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
    });

    it('does not open when disabled', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuRootHost, {
        props: {
          scenario: 'disabled',
          onOpenChange,
        },
      });

      const trigger = screen.getByTestId('context-trigger');

      await fireEvent.contextMenu(trigger, { clientX: 10, clientY: 10, button: 2 });
      await tick();

      expect(screen.queryByTestId('context-popup')).toBe(null);
      expect(onOpenChange.mock.calls.length).toBe(0);
    });
  });

  it('returns focus to the focused surface when closing with Shift+Tab', async () => {
    const user = userEvent.setup();
    render(ContextMenuRootHost, { props: { scenario: 'shift-tab' } });

    const surface = screen.getByRole('button', { name: 'Surface' });
    await user.tab();
    expect(surface).toHaveFocus();
    await fireEvent.contextMenu(surface, { clientX: 20, clientY: 20, button: 2 });
    await waitFor(() => {
      expect(screen.getByRole('menu')).toHaveFocus();
    });

    await user.tab({ shift: true });
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBe(null);
    });
    expect(surface).toHaveFocus();
  });

  it('returns focus to the focused surface when closing with Tab', async () => {
    const user = userEvent.setup();
    render(ContextMenuRootHost, { props: { scenario: 'shift-tab' } });

    const surface = screen.getByRole('button', { name: 'Surface' });
    await user.tab();
    expect(surface).toHaveFocus();
    await fireEvent.contextMenu(surface, { clientX: 20, clientY: 20, button: 2 });
    await waitFor(() => {
      expect(screen.getByRole('menu')).toHaveFocus();
    });

    await user.tab();
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBe(null);
    });
    expect(surface).toHaveFocus();
  });

  it.each([
    { direction: 'ltr' as const, closeKey: 'ArrowLeft', openKey: 'ArrowRight' },
    { direction: 'rtl' as const, closeKey: 'ArrowRight', openKey: 'ArrowLeft' },
  ])(
    'keeps the menu open when pressing $closeKey on a top-level item in $direction while still closing a submenu',
    async ({ direction, closeKey, openKey }) => {
      const user = userEvent.setup();
      render(ContextMenuRootHost, { props: { scenario: 'submenu-close-key', direction } });

      const trigger = screen.getByTestId('context-trigger');
      await fireEvent.contextMenu(trigger, { clientX: 20, clientY: 20, button: 2 });
      const popup = await screen.findByTestId('context-popup');

      await user.keyboard('{ArrowDown}');
      const topItem = screen.getByRole('menuitem', { name: 'Top item' });
      expect(topItem).toHaveFocus();

      await user.keyboard(`{${closeKey}}`);
      expect(popup).toBeInTheDocument();
      expect(topItem).toHaveFocus();

      // Open submenu and confirm the submenu close key still closes the submenu.
      await user.keyboard('{ArrowDown}');
      const submenuTrigger = screen.getByRole('menuitem', { name: 'More' });
      expect(submenuTrigger).toHaveFocus();

      await user.keyboard(`{${openKey}}`);
      const subItem = await screen.findByRole('menuitem', { name: 'Sub item' });
      await waitFor(() => {
        expect(subItem).toHaveFocus();
      });

      await user.keyboard(`{${closeKey}}`);
      await waitFor(() => {
        expect(screen.queryByTestId('submenu-popup')).toBe(null);
      });
      expect(popup).toBeInTheDocument();
      expect(submenuTrigger).toHaveFocus();
    },
  );
});
