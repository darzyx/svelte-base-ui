import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import MenubarHost from './__fixtures__/MenubarHost.svelte';

function pressWithTouch(element: Element) {
  fireEvent.pointerDown(element, { pointerType: 'touch' });
  fireEvent.mouseDown(element);
}

function isScrollLocked(doc: Document): boolean {
  const html = doc.documentElement;
  const body = doc.body;
  return (
    html.style.overflow === 'hidden' ||
    body.style.overflow === 'hidden' ||
    html.style.overflowY === 'hidden' ||
    body.style.overflowY === 'hidden' ||
    body.style.position === 'fixed'
  );
}

describe('<Menubar /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(async () => {
    cleanup();
    // Wait for scrollLock's 100ms deferred release if a previous test locked scroll
    await waitFor(() => {
      expect(isScrollLocked(document)).toBe(false);
    });
  });

  describe.for([
    { name: 'contained triggers', variant: 'contained' as const },
    { name: 'detached triggers', variant: 'detached' as const },
    { name: 'multiple contained triggers', variant: 'multiple-contained' as const },
  ])('when using $name', ({ variant }) => {
    describe('click interactions', () => {
      it('should open the menu after clicking on its trigger and close it when clicking again', async () => {
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');

        await userEvent.click(fileTrigger);
        await screen.findByTestId('file-menu');

        await userEvent.click(fileTrigger);
        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).toBe(null);
        });
      });
    });

    describe('hover behavior', () => {
      it('should not open submenus on hover when no submenu is already open', async () => {
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        await userEvent.hover(fileTrigger);

        expect(screen.queryByTestId('file-menu')).toBe(null);
      });

      it('should open submenus on hover when another submenu is already open', async () => {
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        await userEvent.click(fileTrigger);

        await screen.findByTestId('file-menu');
        await waitFor(() => {
          expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
        });

        const editTrigger = screen.getByTestId('edit-trigger');
        await userEvent.hover(editTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('edit-menu')).not.toBe(null);
        });
        expect(screen.queryByTestId('file-menu')).toBe(null);

        const viewTrigger = screen.getByTestId('view-trigger');
        await userEvent.hover(viewTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('view-menu')).not.toBe(null);
        });
        expect(screen.queryByTestId('edit-menu')).toBe(null);
      });

      it('should open nested submenus on hover when parent menu is open', async () => {
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        await userEvent.click(fileTrigger);

        await waitFor(() => {
          expect(screen.getByTestId('file-menu')).not.toBe(null);
        });
        await waitFor(() => {
          expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
        });

        const shareTrigger = await screen.findByTestId('share-trigger');
        await userEvent.hover(shareTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('share-menu')).not.toBe(null);
        });
      });

      it('should open another menu on hover when a nested submenu is open', async () => {
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        await userEvent.click(fileTrigger);

        await waitFor(() => {
          expect(screen.getByTestId('file-menu')).not.toBe(null);
        });
        await waitFor(() => {
          expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
        });

        const shareTrigger = await screen.findByTestId('share-trigger');
        await userEvent.hover(shareTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('share-menu')).not.toBe(null);
        });

        await userEvent.hover(screen.getByTestId('share-item-1'));

        const editTrigger = screen.getByTestId('edit-trigger');
        await userEvent.hover(editTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('edit-menu')).not.toBe(null);
        });

        expect(screen.queryByTestId('file-menu')).toBe(null);
        expect(screen.queryByTestId('share-menu')).toBe(null);
      });
    });

    describe('closeOnClick on nested items behavior', () => {
      it('should respect closeOnClick on nested items when the menu was opened on click', async () => {
        render(MenubarHost, { props: { variant } });

        const viewTrigger = screen.getByTestId('view-trigger');
        await userEvent.click(viewTrigger);
        await screen.findByTestId('view-menu');

        const layoutTrigger = screen.getByTestId('layout-trigger');
        await userEvent.hover(layoutTrigger);
        await screen.findByTestId('layout-menu');

        const layoutItem2 = screen.getByTestId('layout-item-2');
        await userEvent.click(layoutItem2);

        await waitFor(() => {
          expect(screen.queryByTestId('layout-menu')).not.toBe(null);
        });
      });

      it('should respect closeOnClick on nested items when the menu was opened on hover', async () => {
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        const viewTrigger = screen.getByTestId('view-trigger');

        await userEvent.click(fileTrigger);
        await screen.findByTestId('file-menu');

        await userEvent.hover(viewTrigger);
        await screen.findByTestId('view-menu');

        const layoutTrigger = screen.getByTestId('layout-trigger');
        await userEvent.hover(layoutTrigger);
        await screen.findByTestId('layout-menu');

        const layoutItem2 = screen.getByTestId('layout-item-2');
        await userEvent.click(layoutItem2);

        await waitFor(() => {
          expect(screen.queryByTestId('layout-menu')).not.toBe(null);
        });
      });
    });

    describe('keyboard interactions', () => {
      it('should close the menu with Escape key', async () => {
        render(MenubarHost, { props: { variant } });
        const fileTrigger = screen.getByTestId('file-trigger');

        fileTrigger.focus();
        await userEvent.keyboard('{Enter}');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });

        await userEvent.keyboard('{Escape}');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).toBe(null);
        });
      });
    });

    describe('scroll locking', () => {
      it('applies scroll lock when a touch-opened submenu covers the viewport width', async () => {
        render(MenubarHost, { props: { variant: 'scroll-lock-wide' } });

        const trigger = screen.getByTestId('file-trigger');
        pressWithTouch(trigger);

        const menu = await screen.findByRole('menu');
        const doc = menu.ownerDocument;

        await waitFor(() => {
          expect(isScrollLocked(doc)).toBe(true);
        });
      });

      it('does not apply scroll lock when a touch-opened submenu is narrower than the viewport', async () => {
        render(MenubarHost, { props: { variant: 'scroll-lock-narrow' } });

        const trigger = screen.getByTestId('file-trigger');
        pressWithTouch(trigger);

        const menu = await screen.findByRole('menu');
        const doc = menu.ownerDocument;

        expect(isScrollLocked(doc)).toBe(false);
      });

      it('updates scroll lock when handing off between top-level touch-opened menus', async () => {
        render(MenubarHost, { props: { variant: 'scroll-lock-handoff' } });

        const fileTrigger = screen.getByTestId('file-trigger');
        const editTrigger = screen.getByTestId('edit-trigger');
        const doc = fileTrigger.ownerDocument;

        pressWithTouch(fileTrigger);
        await screen.findByTestId('file-menu');

        await waitFor(() => {
          expect(isScrollLocked(doc)).toBe(true);
        });

        pressWithTouch(editTrigger);
        await screen.findByTestId('edit-menu');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).toBe(null);
        });

        await waitFor(() => {
          expect(isScrollLocked(doc)).toBe(false);
        });
      });
    });

    it('correctly opens new menu on hover after clicking on its trigger and entering from hover (#2222)', async () => {
      render(MenubarHost, { props: { variant } });

      const fileTrigger = screen.getByTestId('file-trigger');
      const editTrigger = screen.getByTestId('edit-trigger');
      await userEvent.click(fileTrigger);

      await waitFor(() => {
        expect(screen.queryByTestId('file-menu')).not.toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
      });

      await userEvent.hover(editTrigger);
      await waitFor(() => {
        expect(screen.queryByTestId('edit-menu')).not.toBe(null);
      });

      await userEvent.click(editTrigger);
      await waitFor(() => {
        expect(screen.queryByTestId('edit-menu')).toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByRole('menubar')).not.toHaveAttribute('data-has-submenu-open');
      });

      await userEvent.click(fileTrigger);
      await waitFor(() => {
        expect(screen.queryByTestId('file-menu')).not.toBe(null);
      });
      await waitFor(() => {
        expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
      });

      await userEvent.hover(editTrigger);
      await waitFor(() => {
        expect(screen.queryByTestId('edit-menu')).not.toBe(null);
      });
    });
  });
});
