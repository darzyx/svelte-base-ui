import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import type { MenuRootChangeEventDetails } from '../types.js';
import MenuTriggerlessHost from '../__fixtures__/MenuTriggerlessHost.svelte';

describe('<Menu.Root /> without a trigger', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  async function focusItem(name: string) {
    const item = await screen.findByRole('menuitem', { name });
    item.focus();
    await tick();
    return item;
  }

  describe.each(['ltr', 'rtl'] as const)('%s', (direction) => {
    it.each([false, true])(
      'keeps nested Escape and focus local, keepMounted=%s',
      async (keepMounted) => {
        const user = userEvent.setup();
        const changed = vi.fn();
        render(MenuTriggerlessHost, {
          props: { scenario: 'nested-escape', direction, keepMounted, onOpenChange: changed },
        });

        const more = await focusItem('More');
        const root = screen.getByRole('menu');
        const openKey = direction === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}';

        await user.keyboard(openKey);
        await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Leaf' })).toHaveFocus());
        expect(changed).not.toHaveBeenCalled();
        expect(root).toHaveAttribute('data-open');

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Leaf' })).toBeNull());
        expect(more).toHaveFocus();
        expect(changed).not.toHaveBeenCalled();

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(changed).toHaveBeenCalledExactlyOnceWith(
          false,
          expect.objectContaining({ reason: 'escape-key' }),
        );
        expect(root.isConnected).toBe(keepMounted);
      },
    );
  });

  it.each([false, true])(
    'supports an external anchor across reopen, keepMounted=%s',
    async (keepMounted) => {
      const user = userEvent.setup();
      const changed = vi.fn();
      render(MenuTriggerlessHost, {
        props: {
          scenario: 'external-anchor',
          keepMounted,
          onOpenChange: (open: boolean, details: MenuRootChangeEventDetails) =>
            changed(open, details.reason),
        },
      });

      const anchor = screen.getByRole('button', { name: 'Open' });

      async function openAndSelect() {
        await user.click(anchor);
        await focusItem('More');
        await user.keyboard('{ArrowRight}');
        const nested = await screen.findByRole('menuitem', { name: 'Nested' });
        await waitFor(() => expect(nested).toHaveFocus());
        expect(changed).not.toHaveBeenCalled();

        await user.click(nested);
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(changed).toHaveBeenCalledExactlyOnceWith(false, 'item-press');
        await waitFor(() => expect(anchor).toHaveFocus());
        changed.mockClear();
      }

      await openAndSelect();
      await openAndSelect();
    },
  );

  it.each(['click', 'hover'] as const)(
    'closes a sibling submenu without closing the root on %s',
    async (method) => {
      const user = userEvent.setup();
      const changed = vi.fn();
      const firstChanged = vi.fn();
      render(MenuTriggerlessHost, {
        props: {
          scenario: 'sibling-submenus',
          openOnHover: method === 'hover',
          onOpenChange: changed,
          onFirstSubmenuOpenChange: firstChanged,
        },
      });

      await user[method](await focusItem('First'));
      await screen.findByRole('menuitem', { name: 'First item' });
      firstChanged.mockClear();

      await user[method](screen.getByRole('menuitem', { name: 'Second' }));
      await screen.findByRole('menuitem', { name: 'Second item' });
      await waitFor(() =>
        expect(screen.queryByRole('menuitem', { name: 'First item' })).toBeNull(),
      );
      expect(firstChanged).toHaveBeenCalledExactlyOnceWith(
        false,
        expect.objectContaining({
          reason: expect.stringMatching(
            method === 'hover' ? /^(trigger-hover|sibling-open)$/ : /^sibling-open$/,
          ),
        }),
      );
      expect(changed).not.toHaveBeenCalled();
    },
  );

  it('keeps an initially open submenu attached to the root', async () => {
    const changed = vi.fn();
    const completed = vi.fn();
    render(MenuTriggerlessHost, {
      props: {
        scenario: 'initially-open-submenu',
        onOpenChange: changed,
        onSubmenuComplete: completed,
      },
    });

    await waitFor(() => expect(completed).toHaveBeenCalledWith(true));
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    expect(changed).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    'preserves real trigger registration, initially present=%s',
    async (initialTrigger) => {
      const user = userEvent.setup();
      const changed = vi.fn();
      render(MenuTriggerlessHost, {
        props: {
          scenario: 'dynamic-trigger',
          initialTrigger,
          onOpenChange: changed,
        },
      });

      await focusItem('More');
      await user.keyboard('{F2}');
      const trigger = screen.getByRole('button', { name: 'Options' });
      expect(trigger).toBeInTheDocument();

      await user.keyboard('{ArrowRight}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Nested' })).toHaveFocus());
      expect(changed).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Nested' })).toBeNull());

      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );
});
