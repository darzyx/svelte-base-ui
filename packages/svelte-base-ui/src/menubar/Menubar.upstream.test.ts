import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { Menubar } from './index.js';
import MenubarHost from './__fixtures__/MenubarHost.svelte';

function pressWithTouch(element: Element) {
  fireEvent.pointerDown(element, { pointerType: 'touch', button: 0 });
  fireEvent.mouseDown(element, { button: 0 });
  fireEvent.pointerUp(element, { pointerType: 'touch', button: 0 });
  fireEvent.mouseUp(element, { button: 0 });
  fireEvent.click(element, { button: 0 });
}

function dispatchTouchClick(element: Element) {
  const EventCtor = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
  const ev = new EventCtor('click', { bubbles: true, cancelable: true });
  if (!('pointerType' in ev) || (ev as PointerEvent).pointerType !== 'touch') {
    Object.defineProperty(ev, 'pointerType', { value: 'touch' });
  }
  element.dispatchEvent(ev);
}

describe('<Menubar /> (upstream unit parity)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('throws when the menubar context is missing', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(MenubarHost, { props: { variant: 'missing-context' } })).toThrow(
        'Base UI: MenubarContext is missing. Menubar parts must be placed within <Menubar>.',
      );
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('ignores a delayed touch click immediately after focus opens another menu', async () => {
    const user = userEvent.setup();
    render(MenubarHost, { props: { variant: 'contained' } });

    await user.click(screen.getByTestId('file-trigger'));
    await screen.findByTestId('file-menu');

    const editTrigger = screen.getByTestId('edit-trigger');

    vi.useFakeTimers();
    try {
      editTrigger.focus();
      await tick();
      screen.getByTestId('edit-menu');

      dispatchTouchClick(editTrigger);
      await tick();
      expect(screen.queryByTestId('edit-menu')).not.toBe(null);

      vi.advanceTimersByTime(310);
      await tick();
    } finally {
      vi.useRealTimers();
    }

    dispatchTouchClick(editTrigger);
    await tick();

    await waitFor(() => {
      expect(screen.queryByTestId('edit-menu')).toBe(null);
    });
  });

  it('closes on a touch item click immediately after focus opens another menu', async () => {
    const user = userEvent.setup();
    render(MenubarHost, { props: { variant: 'contained' } });

    await user.click(screen.getByTestId('file-trigger'));
    await screen.findByTestId('file-menu');

    vi.useFakeTimers();
    try {
      screen.getByTestId('edit-trigger').focus();
      await tick();

      dispatchTouchClick(screen.getByTestId('edit-item-1'));
      await tick();
    } finally {
      vi.useRealTimers();
    }

    await waitFor(() => {
      expect(screen.queryByTestId('edit-menu')).toBe(null);
    });
  });

  it('keeps focus on an outside target when a triggerless menubar menu closes', async () => {
    const user = userEvent.setup();
    render(MenubarHost, { props: { variant: 'triggerless' } });

    const outside = screen.getByTestId('outside');
    await user.click(outside);

    await waitFor(() => {
      expect(screen.getByTestId('triggerless-menu')).not.toHaveAttribute('data-open');
    });
    expect(outside).toHaveFocus();
  });

  describe.for([
    { name: 'contained triggers', variant: 'contained' as const },
    { name: 'detached triggers', variant: 'detached' as const },
    { name: 'multiple contained triggers', variant: 'multiple-contained' as const },
  ])('when using $name', ({ variant }) => {
    describe('focus behavior', () => {
      it('focuses a menubar item without immediately opening the menu', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });

        await user.tab();

        const fileTrigger = screen.getByTestId('file-trigger');
        await waitFor(() => {
          expect(fileTrigger).toHaveFocus();
        });
        expect(screen.queryByTestId('file-menu')).toBe(null);

        await user.keyboard('{Enter}');
        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });
      });
    });

    describe('keyboard interactions', () => {
      it('should navigate between menubar items with arrow keys', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        const editTrigger = screen.getByTestId('edit-trigger');

        fileTrigger.focus();
        await waitFor(() => {
          expect(fileTrigger).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');
        await waitFor(() => {
          expect(editTrigger).toHaveFocus();
        });
      });

      it('moves focus to the first and last triggers with Home and End', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        const viewTrigger = screen.getByTestId('view-trigger');

        fileTrigger.focus();

        await user.keyboard('{End}');
        await waitFor(() => {
          expect(viewTrigger).toHaveFocus();
        });

        await user.keyboard('{Home}');
        await waitFor(() => {
          expect(fileTrigger).toHaveFocus();
        });
      });

      it('should open the menu with Space key', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });
        const fileTrigger = screen.getByTestId('file-trigger');

        fileTrigger.focus();
        await user.keyboard(' ');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });
      });

      it('should navigate within the menu using arrow keys', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });
        const fileTrigger = screen.getByTestId('file-trigger');

        fileTrigger.focus();
        await user.keyboard('{Enter}');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });

        const firstItem = screen.getByTestId('file-item-1');
        await waitFor(() => {
          expect(firstItem).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        const secondItem = screen.getByTestId('file-item-2');
        await waitFor(() => {
          expect(secondItem).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        const shareTrigger = screen.getByTestId('share-trigger');
        await waitFor(() => {
          expect(shareTrigger).toHaveFocus();
        });
      });

      it('should open the submenu with right arrow key', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });
        const fileTrigger = screen.getByTestId('file-trigger');

        fileTrigger.focus();
        await user.keyboard('{Enter}');
        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });

        await waitFor(() => {
          expect(screen.getByTestId('file-item-1')).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          expect(screen.getByTestId('file-item-2')).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          expect(screen.getByTestId('share-trigger')).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');

        await waitFor(() => {
          expect(screen.queryByTestId('share-menu')).not.toBe(null);
        });

        const submenuItem = screen.getByTestId('share-item-1');
        await waitFor(() => {
          expect(submenuItem).toHaveFocus();
        });
      });

      it('should close submenu with left arrow key and return focus to submenu trigger', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });
        const fileTrigger = screen.getByTestId('file-trigger');

        fileTrigger.focus();
        await user.keyboard('{Enter}');
        await waitFor(() => {
          expect(screen.getByTestId('file-item-1')).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
          expect(screen.getByTestId('file-item-2')).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        const shareTrigger = screen.getByTestId('share-trigger');
        await waitFor(() => {
          expect(shareTrigger).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');
        await waitFor(() => {
          expect(screen.queryByTestId('share-menu')).not.toBe(null);
        });
        await waitFor(() => {
          expect(screen.getByTestId('share-item-1')).toHaveFocus();
        });

        await user.keyboard('{ArrowLeft}');

        await waitFor(() => {
          expect(screen.queryByTestId('share-menu')).toBe(null);
        });

        expect(shareTrigger).toHaveFocus();
      });

      it('closes open submenus when navigating to the next menubar item with ArrowRight', async () => {
        const rootOnOpenChange = vi.fn();
        const submenuOnOpenChange = vi.fn();
        const nextOnOpenChange = vi.fn();
        const user = userEvent.setup();

        render(MenubarHost, {
          props: {
            variant: 'spy-submenu',
            rootOnOpenChange,
            submenuOnOpenChange,
            nextOnOpenChange,
          },
        });

        const fileTrigger = screen.getByTestId('menubar-file-trigger');
        fileTrigger.focus();
        await user.keyboard('{Enter}');
        await screen.findByTestId('menubar-file-menu');

        await waitFor(() => {
          expect(screen.getByTestId('menubar-file-item')).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        const submenuTrigger = screen.getByTestId('menubar-submenu-trigger');
        await waitFor(() => {
          expect(submenuTrigger).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');
        await screen.findByTestId('menubar-submenu-menu');

        await waitFor(() => {
          expect(screen.getByTestId('menubar-submenu-item')).toHaveFocus();
        });

        await user.keyboard('{ArrowRight}');

        await screen.findByTestId('menubar-next-menu');

        await waitFor(() => {
          expect(screen.queryByTestId('menubar-submenu-menu')).toBe(null);
        });
        await waitFor(() => {
          expect(screen.queryByTestId('menubar-file-menu')).toBe(null);
        });

        expect(submenuOnOpenChange.mock.lastCall?.[0]).toBe(false);
        expect(rootOnOpenChange.mock.lastCall?.[0]).toBe(false);
        expect(nextOnOpenChange.mock.lastCall?.[0]).toBe(true);
      });

      it('should navigate between menus using left/right arrow keys when menus are open', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });
        const fileTrigger = screen.getByTestId('file-trigger');

        fileTrigger.focus();
        await user.keyboard('{Enter}');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });

        await user.keyboard('{ArrowRight}');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).toBe(null);
        });
        await waitFor(() => {
          expect(screen.queryByTestId('edit-menu')).not.toBe(null);
        });
      });
    });

    describe('mixed mouse and keyboard interactions', () => {
      it('should allow keyboard navigation after opening a menu with mouse click', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        await user.click(fileTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });

        await user.keyboard('{ArrowDown}');
        const firstItem = screen.getByTestId('file-item-1');
        await waitFor(() => {
          expect(firstItem).toHaveFocus();
        });

        await user.keyboard('{ArrowDown}');
        const secondItem = screen.getByTestId('file-item-2');
        await waitFor(() => {
          expect(secondItem).toHaveFocus();
        });
      });

      it('should allow clicking a menu trigger then navigating to another menu with keyboard', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        await user.click(fileTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).not.toBe(null);
        });

        await user.keyboard('{ArrowRight}');

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).toBe(null);
        });
        await waitFor(() => {
          expect(screen.queryByTestId('edit-menu')).not.toBe(null);
        });
      });
    });

    describe('touch interactions', () => {
      it('closes the entire tree on a single outside press after opening a submenu', async () => {
        render(MenubarHost, { props: { variant: 'outside-wrapper', innerVariant: variant } });

        const fileTrigger = screen.getByTestId('file-trigger');
        pressWithTouch(fileTrigger);

        await screen.findByTestId('file-menu');

        const shareTrigger = await screen.findByTestId('share-trigger');
        pressWithTouch(shareTrigger);

        await screen.findByTestId('share-menu');

        const outside = screen.getByTestId('outside');
        pressWithTouch(outside);

        await waitFor(() => {
          expect(screen.queryByTestId('file-menu')).toBe(null);
        });
        expect(screen.queryByTestId('share-menu')).toBe(null);
      });
    });

    describe('prop: loopFocus', () => {
      describe('when loopFocus == true', () => {
        it('should loop around to the first item after the last one', async () => {
          const user = userEvent.setup();
          render(MenubarHost, { props: { variant, loopFocus: true } });

          const firstItem = screen.getByTestId('file-trigger');
          firstItem.focus();

          await user.keyboard('{ArrowRight}');
          await user.keyboard('{ArrowRight}');

          const lastItem = screen.getByTestId('view-trigger');
          expect(lastItem).toHaveFocus();

          await user.keyboard('{ArrowRight}');
          expect(firstItem).toHaveFocus();
        });

        it('should loop around to the last item after the first one', async () => {
          const user = userEvent.setup();
          render(MenubarHost, { props: { variant, loopFocus: true } });

          const fileTrigger = screen.getByTestId('file-trigger');
          fileTrigger.focus();

          await waitFor(() => {
            expect(fileTrigger).toHaveFocus();
          });

          await user.keyboard('{ArrowLeft}');
          const lastItem = screen.getByTestId('view-trigger');
          await waitFor(() => {
            expect(lastItem).toHaveFocus();
          });
        });
      });

      describe('when loopFocus == false', () => {
        it('should stay on the last item when navigating beyond it', async () => {
          const user = userEvent.setup();
          render(MenubarHost, { props: { variant, loopFocus: false } });

          const fileTrigger = screen.getByTestId('file-trigger');
          fileTrigger.focus();

          await user.keyboard('{ArrowRight}');
          await waitFor(() => {
            expect(screen.queryByTestId('edit-trigger')).not.toBe(null);
          });

          await user.keyboard('{ArrowRight}');
          const lastItem = screen.getByTestId('view-trigger');
          await waitFor(() => {
            expect(lastItem).toHaveFocus();
          });

          await user.keyboard('{ArrowRight}');
          await waitFor(() => {
            expect(lastItem).toHaveFocus();
          });
        });

        it('should stay on the first item when navigating before it', async () => {
          const user = userEvent.setup();
          render(MenubarHost, { props: { variant, loopFocus: false } });

          const firstItem = screen.getByTestId('file-trigger');
          firstItem.focus();

          await user.keyboard('{ArrowLeft}');
          expect(firstItem).toHaveFocus();
        });
      });
    });

    describe('prop: disabled', () => {
      it('disables child menus when menubar is disabled', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant, disabled: true } });

        const fileTrigger = screen.getByTestId('file-trigger');
        expect(fileTrigger).toHaveAttribute('disabled');

        await user.tab();
        expect(fileTrigger).not.toHaveFocus();
        expect(document.body).toHaveFocus();

        await user.click(fileTrigger);
        expect(screen.queryByTestId('file-menu')).toBe(null);
      });
    });

    describe('role', () => {
      it('sets role="menubar" on the root element', () => {
        render(MenubarHost, { props: { variant } });
        expect(screen.queryByRole('menubar')).not.toBe(null);
      });

      it('sets aria-orientation on the root element', () => {
        render(Menubar, { props: { orientation: 'vertical' } });
        expect(screen.getByRole('menubar')).toHaveAttribute('aria-orientation', 'vertical');
      });

      it('moves between triggers with the main-axis arrow keys when vertical', async () => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant: 'vertical-nav' } });

        const firstTrigger = screen.getByTestId('first-trigger');
        firstTrigger.focus();

        await user.keyboard('[ArrowDown]');

        expect(screen.getByTestId('second-trigger')).toHaveFocus();
        expect(screen.queryByRole('menu')).toBe(null);
      });

      it.each([
        { direction: 'ltr', openKey: 'ArrowRight', oppositeKey: 'ArrowLeft' },
        { direction: 'rtl', openKey: 'ArrowLeft', oppositeKey: 'ArrowRight' },
      ] as const)(
        'opens a menu of a vertical $direction menubar with $openKey',
        async ({ direction, openKey, oppositeKey }) => {
          const user = userEvent.setup();
          render(MenubarHost, { props: { variant: 'vertical-direction', direction } });

          const firstTrigger = screen.getByTestId('first-trigger');
          firstTrigger.focus();

          await user.keyboard(`[${oppositeKey}]`);
          expect(screen.queryByRole('menu')).toBe(null);

          await user.keyboard(`[${openKey}]`);
          await screen.findByRole('menu');
        },
      );

      it('sets role="menuitem" on menu triggers', () => {
        render(MenubarHost, { props: { variant } });
        const menuItems = screen.getAllByRole('menuitem');
        expect(menuItems).toHaveLength(3);
      });
    });
  });

  it('renders contained top-level portal ownership as an allowed menubar child', async () => {
    const user = userEvent.setup();
    render(MenubarHost, { props: { variant: 'contained' } });

    await user.click(screen.getByTestId('file-trigger'));

    const fileMenu = await screen.findByTestId('file-menu');
    const fileMenuPortal = fileMenu.closest('[data-base-ui-portal]');
    const fileMenuPortalId = fileMenuPortal?.id ?? '';
    const owner = screen.getByRole('menubar').querySelector('span[aria-owns]');

    expect(fileMenuPortalId).not.toBe('');
    expect(owner).toHaveAttribute('role', 'group');
    expect(owner).not.toHaveAttribute('aria-hidden');
    expect(owner).toHaveAttribute('aria-owns', fileMenuPortalId);
  });

  it('renders detached top-level portal ownership without an accessibility role', async () => {
    const user = userEvent.setup();
    render(MenubarHost, { props: { variant: 'detached' } });

    await user.click(screen.getByTestId('file-trigger'));

    const fileMenu = await screen.findByTestId('file-menu');
    const fileMenuPortal = fileMenu.closest('[data-base-ui-portal]');
    const fileMenuPortalId = fileMenuPortal?.id ?? '';
    const owner = fileMenu.ownerDocument.querySelector('span[aria-owns]');

    expect(fileMenuPortalId).not.toBe('');
    expect(owner).toHaveAttribute('aria-owns', fileMenuPortalId);
    expect(screen.getByRole('menubar')).not.toContainElement(owner as HTMLElement | null);
    expect(owner).not.toHaveAttribute('role');
  });

  describe('disabled state', () => {
    it('keeps the menubar reachable when the first trigger is disabled', async () => {
      const user = userEvent.setup();
      render(MenubarHost, { props: { variant: 'first-disabled' } });

      const fileTrigger = screen.getByTestId('file-trigger');
      const editTrigger = screen.getByTestId('edit-trigger');

      expect(fileTrigger).toHaveAttribute('disabled');
      expect(fileTrigger).toHaveAttribute('tabindex', '-1');
      expect(editTrigger).toHaveAttribute('tabindex', '0');

      await user.tab();
      expect(editTrigger).toHaveFocus();
    });

    it('disables menu items while the menubar is disabled', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();
      render(MenubarHost, {
        props: { variant: 'menubar-disabled-open', onItemClick: handleClick },
      });

      const item = screen.getByTestId('file-item');
      expect(item).toHaveAttribute('aria-disabled', 'true');

      await user.click(item);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('filterable menubar menus', () => {
    it.each(['horizontal', 'vertical'] as const)(
      'preserves %s trigger navigation',
      async (orientation) => {
        const user = userEvent.setup();
        render(MenubarHost, { props: { variant: 'filterable', orientation } });

        const file = screen.getByRole('menuitem', { name: 'File' });
        const edit = screen.getByRole('menuitem', { name: 'Edit' });
        const nextKey = orientation === 'vertical' ? '{ArrowDown}' : '{ArrowRight}';
        const openKey = orientation === 'vertical' ? '{ArrowRight}' : '{ArrowDown}';
        file.focus();
        await user.keyboard(nextKey);
        await waitFor(() => expect(edit).toHaveFocus());
        expect(screen.queryByRole('searchbox')).toBe(null);

        file.focus();
        await user.keyboard(openKey);
        const input = await screen.findByRole('searchbox');
        await waitFor(() => expect(input).toHaveFocus());
        expect(screen.getByRole('menuitem', { name: 'New file' })).toHaveAttribute(
          'data-highlighted',
        );
      },
    );
  });
});
