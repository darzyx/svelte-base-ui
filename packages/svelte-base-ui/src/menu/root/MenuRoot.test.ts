import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { REASONS } from '../../internals/reasons.js';
import { PATIENT_CLICK_THRESHOLD } from '../../utils/popups/popupOpenState.js';
import type { MenuRootChangeEventDetails } from '../types.js';
import MenuRootHost from '../__fixtures__/MenuRootHost.svelte';

describe('<Menu.Root />', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('returns focus on Escape after a controlled root ignores a Shift+Tab close', async () => {
    const user = userEvent.setup();
    render(MenuRootHost, { props: { scenario: 'ignore-shift-tab-close' } });

    const trigger = screen.getByRole('button', { name: 'Toggle' });
    await user.click(trigger);
    await waitFor(() => {
      expect(screen.getByRole('menu')).toHaveFocus();
    });

    await user.tab({ shift: true });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(screen.getByRole('menuitem')).toHaveFocus();
    });

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).toBeNull();
    });
    expect(trigger).toHaveFocus();
  });

  it('keeps focus in the menu when a Shift+Tab close is canceled', async () => {
    const user = userEvent.setup();
    render(MenuRootHost, { props: { scenario: 'cancel-shift-tab' } });

    const menu = screen.getByRole('menu');
    await waitFor(() => {
      expect(menu).toHaveFocus();
    });

    await user.tab({ shift: true });
    expect(menu).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-expanded', 'true');
  });

  describe('opening', () => {
    it('highlights the first item when the items render a microtask after a keyboard opening', async () => {
      const user = userEvent.setup();
      render(MenuRootHost, { props: { scenario: 'microtask-items' } });

      screen.getByTestId('trigger').focus();
      await tick();
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
      });
    });
  });

  it('warns that nested menus ignore the modal prop', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      render(MenuRootHost, { props: { scenario: 'nested-modal-warn' } });
      await tick();
      expect(warnSpy).toHaveBeenCalledWith(
        'Base UI: The `modal` prop is not supported on nested menus. It will be ignored.',
      );
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('does not emit the nested modal warning in production', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      render(MenuRootHost, { props: { scenario: 'nested-modal-warn' } });
      await tick();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
      warnSpy.mockRestore();
    }
  });

  describe.each([
    { name: 'contained triggers', mode: 'contained' as const },
    { name: 'detached triggers', mode: 'detached' as const },
  ])('when using $name', ({ mode }) => {
    it('sets aria-orientation on a horizontal popup', () => {
      render(MenuRootHost, {
        props: { scenario: 'standard', mode, defaultOpen: true, orientation: 'horizontal' },
      });
      expect(screen.getByRole('menu')).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('does not render aria-orientation on a vertical popup', () => {
      render(MenuRootHost, {
        props: { scenario: 'standard', mode, defaultOpen: true },
      });
      expect(screen.getByRole('menu')).not.toHaveAttribute('aria-orientation');
    });

    describe('keyboard navigation', () => {
      it('changes the highlighted item using the arrow keys', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{Enter}');

        const item1 = screen.getByTestId('item-1');
        const item2 = screen.getByTestId('item-2');
        const item3 = screen.getByTestId('item-3');

        await waitFor(() => expect(item1).toHaveFocus());
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(item2).toHaveFocus());
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(item3).toHaveFocus());
        await user.keyboard('{ArrowUp}');
        await waitFor(() => expect(item2).toHaveFocus());
      });

      it('closes with a `detail === 0` click event on keyboard item activation', async () => {
        const user = userEvent.setup();
        const openChangeSpy = vi.fn();
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, onOpenChange: openChangeSpy },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{Enter}');

        const item1 = screen.getByTestId('item-1');
        await waitFor(() => expect(item1).toHaveFocus());

        await user.keyboard('{Enter}');
        await waitFor(() => expect(openChangeSpy.mock.lastCall?.[0]).toBe(false));
        expect(openChangeSpy.mock.lastCall?.[1]?.reason).toBe(REASONS.itemPress);
        expect((openChangeSpy.mock.lastCall?.[1]?.event as MouseEvent).detail).toBe(0);
      });

      it('changes the highlighted item using the Home and End keys', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{Enter}');

        const item1 = screen.getByTestId('item-1');
        const item5 = screen.getByTestId('item-5');
        await waitFor(() => expect(item1).toHaveFocus());

        await user.keyboard('{End}');
        await waitFor(() => expect(item5).toHaveFocus());

        await user.keyboard('{Home}');
        await waitFor(() => expect(item1).toHaveFocus());
      });

      it('includes disabled items during keyboard navigation', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{Enter}');

        const item1 = screen.getByTestId('item-1');
        const item2 = screen.getByTestId('item-2');
        const disabledItem3 = screen.getByTestId('item-3');

        await waitFor(() => expect(item1).toHaveFocus());
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(item2).toHaveFocus());
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(disabledItem3).toHaveFocus());
        expect(disabledItem3).toHaveAttribute('aria-disabled', 'true');
      });

      it('changes the highlighted item using text navigation on label prop', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'typeahead-label-prop', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);
        const items = screen.getAllByRole('menuitem');
        await tick();

        await user.keyboard('b');
        await waitFor(() => expect(items[1]).toHaveFocus());
        expect(items[1]).toHaveAttribute('tabindex', '0');

        await user.keyboard('b');
        await waitFor(() => expect(items[2]).toHaveFocus());
        expect(items[2]).toHaveAttribute('tabindex', '0');
      });

      it('opens a focused submenu trigger with Space when not typing', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode, open: true } });

        const submenuTrigger = screen.getByTestId('submenu-trigger');
        submenuTrigger.focus();
        await tick();

        await user.keyboard(' ');
        expect(screen.queryByTestId('submenu')).not.toBeNull();
      });
    });

    describe('nested menus', () => {
      it('opens submenu on click when openOnHover is false', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, submenuOpenOnHover: false },
        });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        const menu = await screen.findByTestId('menu');
        expect(screen.queryByTestId('submenu')).toBeNull();

        await user.click(await screen.findByTestId('submenu-trigger'));
        expect(menu).not.toBeNull();
        expect(await screen.findByTestId('item-4_1')).toHaveTextContent('Item 4.1');
      });

      it('renders root menu portal ownership without an accessibility role', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        const menu = await screen.findByTestId('menu');
        const menuPortal = menu.closest('[data-base-ui-portal]');
        const menuPortalId = menuPortal?.id ?? '';
        const owner = menu.ownerDocument.querySelector('span[aria-owns]');

        expect(menuPortalId).not.toBe('');
        expect(owner).toHaveAttribute('aria-owns', menuPortalId);
        expect(owner).not.toHaveAttribute('role');
      });

      it('renders submenu portal ownership as an allowed menu child', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, submenuOpenOnHover: false },
        });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        const menu = await screen.findByTestId('menu');
        const submenuTrigger = await screen.findByTestId('submenu-trigger');
        await user.click(submenuTrigger);

        const submenu = await screen.findByTestId('submenu');
        const submenuPortal = submenu.closest('[data-base-ui-portal]');
        const submenuPortalId = submenuPortal?.id ?? '';
        const owner = menu.querySelector('span[aria-owns]');

        expect(submenuPortalId).not.toBe('');
        expect(owner).toHaveAttribute('role', 'group');
        expect(owner).toHaveAttribute('aria-owns', submenuPortalId);
        expect(submenuTrigger).not.toHaveAttribute('aria-owns');
      });

      it('keeps the root menu open when a submenu opens and the trigger render element has a custom id', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            onOpenChange,
            customTriggerId: 'custom-trigger',
            submenuOpenOnHover: false,
          },
        });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await screen.findByTestId('menu');

        await user.click(await screen.findByTestId('submenu-trigger'));
        await screen.findByTestId('submenu');

        expect(screen.getByTestId('menu')).not.toBeNull();
        expect(onOpenChange).not.toHaveBeenCalledWith(
          false,
          expect.objectContaining({ reason: REASONS.siblingOpen }),
        );
      });

      it('closes submenus when focus is lost by shift-tabbing from a nested menu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, submenuDelay: 0 },
        });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await screen.findByTestId('menu');

        const submenuTrigger = await screen.findByTestId('submenu-trigger');
        await user.hover(submenuTrigger);
        await waitFor(() => expect(screen.queryByTestId('submenu')).not.toBeNull());

        const submenuItem = await screen.findByTestId('item-4_1');
        submenuItem.focus();
        await tick();
        expect(submenuItem).toHaveFocus();

        await user.keyboard('{Shift>}{Tab}{/Shift}');

        await waitFor(() => expect(screen.queryByTestId('submenu')).toBeNull());
        expect(submenuTrigger).toHaveFocus();
        expect(screen.getByTestId('menu')).not.toBeNull();
      });

      it('closes the entire tree when clicking outside the deepest submenu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        const menu = await screen.findByTestId('menu');
        await waitFor(() => expect(menu).toHaveFocus());

        await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
        const submenuTrigger1 = await screen.findByTestId('submenu-trigger');
        await waitFor(() => expect(submenuTrigger1).toHaveFocus());

        await user.keyboard('{ArrowRight}');
        await screen.findByTestId('submenu');
        await waitFor(() => expect(screen.getByTestId('item-4_1')).toHaveFocus());

        await user.keyboard('{ArrowDown}{ArrowDown}');
        const submenuTrigger2 = await screen.findByTestId('nested-submenu-trigger');
        await waitFor(() => expect(submenuTrigger2).toHaveFocus());

        await user.keyboard('{ArrowRight}');
        await screen.findByTestId('nested-submenu');

        await user.click(screen.getByTestId('outside'));

        await waitFor(() => expect(screen.queryByTestId('menu')).toBeNull());
        expect(screen.queryByTestId('submenu')).toBeNull();
        expect(screen.queryByTestId('nested-submenu')).toBeNull();
      });
    });

    describe('focus management', () => {
      it('focuses the first item after the menu is opened by keyboard', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{Enter}');

        const [firstItem, ...otherItems] = screen.getAllByRole('menuitem');
        await waitFor(() => expect(firstItem.tabIndex).toBe(0));
        otherItems.forEach((item) => expect(item.tabIndex).toBe(-1));
      });

      it('focuses the first item when down arrow key opens the menu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{ArrowDown}');

        const [firstItem, ...otherItems] = screen.getAllByRole('menuitem');
        await waitFor(() => expect(firstItem).toHaveFocus());
        expect(firstItem.tabIndex).toBe(0);
        otherItems.forEach((item) => expect(item.tabIndex).toBe(-1));
      });

      it('focuses the last item when up arrow key opens the menu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{ArrowUp}');

        const items = screen.getAllByRole('menuitem');
        await waitFor(() => expect(items[4]).toHaveFocus());
        expect(items[4].tabIndex).toBe(0);
        [items[0], items[1], items[2], items[3]].forEach((item) => expect(item.tabIndex).toBe(-1));
      });

      it('focuses the trigger after the menu is closed', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const button = screen.getByRole('button', { name: 'Toggle' });
        await user.click(button);

        const menuItems = await screen.findAllByRole('menuitem');
        await user.click(menuItems[0]);

        expect(button).toHaveFocus();
      });
    });

    describe('focus guards', () => {
      it('closes the menu and moves focus to the next element when tabbing forward from the open menu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode, modal: false } });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await screen.findByTestId('menu');

        const menuItem = screen.getByTestId('item-1');
        menuItem.focus();
        await tick();

        await user.tab();
        expect(screen.getByTestId('after')).toHaveFocus();
        await waitFor(() => expect(screen.queryByTestId('menu')).toBeNull());
      });

      it('closes the menu and moves focus to the trigger when shift-tabbing from the open menu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);
        await screen.findByTestId('menu');

        const menuItem = screen.getByTestId('item-1');
        menuItem.focus();
        await tick();

        await user.keyboard('{Shift>}{Tab}{/Shift}');
        await waitFor(() => expect(trigger).toHaveFocus());
        await waitFor(() => expect(screen.queryByTestId('menu')).toBeNull());
      });
    });

    describe('prop: closeParentOnEsc', () => {
      it('does not close the parent menu when Escape is pressed by default', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();

        await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
        await waitFor(() => expect(screen.getByTestId('submenu-trigger')).toHaveFocus());

        await user.keyboard('{ArrowRight}');
        await waitFor(() => expect(screen.getByTestId('item-4_1')).toHaveFocus());

        await user.keyboard('{Escape}');
        const menus = screen.queryAllByRole('menu', { hidden: false });
        expect(menus).toHaveLength(1);
        expect(menus[0].dataset.testid).toBe('menu');
      });

      it('closes the parent menu when Escape is pressed if closeParentOnEsc=true', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, closeParentOnEsc: true },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();

        await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
        await waitFor(() => expect(screen.getByTestId('submenu-trigger')).toHaveFocus());

        await user.keyboard('{ArrowRight}');
        await waitFor(() =>
          expect(screen.getByRole('menuitem', { name: 'Item 4.1' })).toHaveFocus(),
        );

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu', { hidden: false })).toBeNull());
      });
    });

    describe('prop: modal', () => {
      it('renders an internal backdrop when true', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode, modal: true } });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await screen.findByRole('menu');

        const positioner = screen.getByTestId('menu-positioner');
        expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
      });

      it('does not render an internal backdrop when false', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'standard', mode, modal: false } });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await screen.findByRole('menu');

        const positioner = screen.getByTestId('menu-positioner');
        expect(positioner.previousElementSibling).toBeNull();
      });
    });

    describe('hover close & openOnHover', () => {
      it('does not close after hovering out of a popup opened without trigger hover', async () => {
        render(MenuRootHost, { props: { scenario: 'standard', mode, defaultOpen: true } });
        await screen.findByRole('menu');

        const positioner = screen.getByTestId('menu-positioner');
        fireEvent.mouseEnter(positioner);
        fireEvent.mouseLeave(positioner);

        expect(screen.queryByRole('menu')).not.toBeNull();
      });

      it('does not close after hovering out of a popup opened externally', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, { props: { scenario: 'external-open', mode } });

        await user.click(screen.getByRole('button', { name: 'Show' }));
        await screen.findByRole('menu');

        const positioner = screen.getByTestId('menu-positioner');
        fireEvent.mouseEnter(positioner);
        fireEvent.mouseLeave(positioner);

        expect(screen.queryByRole('menu')).not.toBeNull();
      });

      it('closes after hovering out of a popup opened by its trigger', async () => {
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, modal: false, openOnHover: true, delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);
        expect(screen.queryByRole('menu')).not.toBeNull();

        const positioner = screen.getByTestId('menu-positioner');
        fireEvent.mouseEnter(positioner);
        fireEvent.mouseLeave(positioner);
        expect(screen.queryByRole('menu')).toBeNull();
      });

      it('opens when the trigger is hovered and closes when no longer hovered', async () => {
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, openOnHover: true, delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        fireEvent.mouseEnter(trigger);
        await waitFor(() => expect(screen.queryByRole('menu')).not.toBeNull());

        fireEvent.mouseLeave(trigger, { relatedTarget: document.body });
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      });

      it('does not clear body pointer-events styles when closing a scoped submenu', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            defaultOpen: true,
            submenuDelay: 0,
            submenuCloseDelay: 0,
          },
        });

        const submenuTrigger = screen.getByTestId('submenu-trigger');
        await user.hover(submenuTrigger);
        await waitFor(() => expect(screen.queryByTestId('submenu')).not.toBeNull());

        const prev = document.body.style.pointerEvents;
        try {
          document.body.style.pointerEvents = 'none';
          fireEvent.mouseMove(screen.getByTestId('item-2'));
          await waitFor(() => expect(screen.queryByTestId('submenu')).toBeNull());
          expect(document.body.style.pointerEvents).toBe('none');
        } finally {
          document.body.style.pointerEvents = prev;
        }
      });

      it('scopes submenu safePolygon pointer events to the parent menu with keepMounted portal', async () => {
        const user = userEvent.setup();
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            defaultOpen: true,
            submenuDelay: 0,
            submenuKeepMounted: true,
          },
        });

        await user.hover(screen.getByTestId('submenu-trigger'));
        await waitFor(() => expect(screen.getByTestId('submenu')).not.toBeNull());

        const menu = screen.getByTestId('menu');
        const submenuPositioner = screen.getByTestId('submenu-positioner');
        expect(menu.style.pointerEvents).toBe('none');
        expect(submenuPositioner.style.pointerEvents).toBe('auto');
      });

      it('should not close when submenu is hovered after root menu is hovered', async () => {
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            openOnHover: true,
            delay: 0,
            submenuDelay: 0,
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();

        await userEvent.hover(trigger);
        const menu = await screen.findByTestId('menu');
        await userEvent.hover(menu);

        const submenuTrigger = screen.getByRole('menuitem', { name: 'Item 4' });
        await userEvent.hover(submenuTrigger);
        await screen.findByTestId('submenu');

        const submenu = screen.getByTestId('submenu');
        fireEvent.mouseMove(menu);
        fireEvent.mouseLeave(menu);
        await userEvent.hover(submenu);

        expect(screen.getByTestId('menu')).not.toBeNull();
        expect(screen.getByTestId('submenu')).not.toBeNull();
      });

      describe('fake timers (closeDelay & submenu hover & modal)', () => {
        beforeEach(() => {
          vi.useFakeTimers();
        });

        it('reopens on hover after an impatient click closes via item press', async () => {
          render(MenuRootHost, {
            props: { scenario: 'standard', mode, openOnHover: true, delay: 100 },
          });

          const trigger = screen.getByRole('button', { name: 'Toggle' });
          fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

          await vi.advanceTimersByTimeAsync(100);
          expect(screen.queryByRole('menu')).not.toBeNull();

          await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);
          fireEvent.click(trigger);
          await tick();

          fireEvent.click(screen.getByTestId('item-1'));
          await tick();
          expect(screen.queryByRole('menu')).toBeNull();

          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });
          await vi.advanceTimersByTimeAsync(100);
          expect(screen.queryByRole('menu')).not.toBeNull();
        });

        it('treats hover-opened menus as modal after a click', async () => {
          render(MenuRootHost, {
            props: { scenario: 'standard', mode, openOnHover: true, delay: 0 },
          });

          const trigger = screen.getByRole('button', { name: 'Toggle' });
          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger);
          await tick();
          expect(screen.queryByRole('menu')).not.toBeNull();

          const positioner = screen.getByTestId('menu-positioner');
          expect(positioner.previousElementSibling).toBeNull();

          await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);
          fireEvent.click(trigger);
          await tick();
          expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
        });

        it('closes after closeDelay', async () => {
          render(MenuRootHost, {
            props: {
              scenario: 'standard',
              mode,
              openOnHover: true,
              delay: 0,
              closeDelay: 100,
            },
          });

          const trigger = screen.getByRole('button', { name: 'Toggle' });
          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger);
          await tick();
          expect(screen.getByText('Item 1')).not.toBeNull();

          fireEvent.mouseLeave(trigger);
          await vi.advanceTimersByTimeAsync(50);
          expect(screen.getByText('Item 1')).not.toBeNull();

          await vi.advanceTimersByTimeAsync(50);
          expect(screen.queryByText('Item 1')).toBeNull();
        });

        it('closes submenu after closeDelay when hovering a sibling item', async () => {
          render(MenuRootHost, {
            props: {
              scenario: 'standard',
              mode,
              openOnHover: true,
              delay: 0,
              submenuDelay: 0,
              submenuCloseDelay: 100,
            },
          });

          const trigger = screen.getByRole('button', { name: 'Toggle' });
          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger);
          await tick();

          const submenuTrigger = screen.getByRole('menuitem', { name: 'Item 4' });
          fireEvent.mouseEnter(submenuTrigger);
          fireEvent.mouseMove(submenuTrigger);
          await tick();
          expect(screen.queryByTestId('submenu')).not.toBeNull();

          const siblingItem = screen.getByRole('menuitem', { name: 'Item 1' });
          fireEvent.mouseMove(siblingItem);

          await vi.advanceTimersByTimeAsync(50);
          expect(screen.queryByTestId('submenu')).not.toBeNull();

          await vi.advanceTimersByTimeAsync(50);
          expect(screen.queryByTestId('submenu')).toBeNull();
        });

        it('does not restart closeDelay on repeated mousemove over sibling items', async () => {
          render(MenuRootHost, {
            props: {
              scenario: 'standard',
              mode,
              openOnHover: true,
              delay: 0,
              submenuDelay: 0,
              submenuCloseDelay: 100,
            },
          });

          const trigger = screen.getByRole('button', { name: 'Toggle' });
          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger);
          await tick();

          const submenuTrigger = screen.getByRole('menuitem', { name: 'Item 4' });
          fireEvent.mouseEnter(submenuTrigger);
          fireEvent.mouseMove(submenuTrigger);
          await tick();
          expect(screen.queryByTestId('submenu')).not.toBeNull();

          const siblingItem = screen.getByRole('menuitem', { name: 'Item 1' });
          fireEvent.mouseMove(siblingItem);
          await vi.advanceTimersByTimeAsync(80);
          expect(screen.queryByTestId('submenu')).not.toBeNull();

          fireEvent.mouseMove(siblingItem);
          await vi.advanceTimersByTimeAsync(20);
          expect(screen.queryByTestId('submenu')).toBeNull();
        });

        it('opens a submenu after a plain delay without waiting for the pointer to rest', async () => {
          render(MenuRootHost, {
            props: { scenario: 'standard', mode, open: true, submenuDelay: 100 },
          });

          const submenuTrigger = screen.getByTestId('submenu-trigger');
          fireEvent.mouseEnter(submenuTrigger);
          fireEvent.mouseMove(submenuTrigger, { movementX: 10 });

          await vi.advanceTimersByTimeAsync(40);
          fireEvent.mouseMove(submenuTrigger, { movementX: 10 });
          await vi.advanceTimersByTimeAsync(40);
          fireEvent.mouseMove(submenuTrigger, { movementX: 10 });
          await vi.advanceTimersByTimeAsync(40);

          expect(screen.queryByTestId('submenu')).not.toBeNull();
        });

        it('cancels a pending submenu hover-open when the pointer leaves via mouseout', async () => {
          render(MenuRootHost, {
            props: { scenario: 'standard', mode, open: true, submenuDelay: 100 },
          });

          const submenuTrigger = screen.getByTestId('submenu-trigger');
          const otherItem = screen.getByTestId('item-1');

          fireEvent.mouseMove(submenuTrigger, { movementX: 10 });
          fireEvent.mouseEnter(submenuTrigger);
          fireEvent.mouseOut(submenuTrigger, { relatedTarget: otherItem });

          await vi.advanceTimersByTimeAsync(200);
          expect(screen.queryByTestId('submenu')).toBeNull();
        });

        it('keeps a pending submenu hover-open when mouseout stays within the trigger', async () => {
          render(MenuRootHost, {
            props: { scenario: 'standard', mode, open: true, submenuDelay: 100 },
          });

          const submenuTrigger = screen.getByTestId('submenu-trigger');
          fireEvent.mouseMove(submenuTrigger, { movementX: 10 });
          fireEvent.mouseEnter(submenuTrigger);
          fireEvent.mouseOut(submenuTrigger, { relatedTarget: submenuTrigger });

          await vi.advanceTimersByTimeAsync(200);
          expect(screen.queryByTestId('submenu')).not.toBeNull();
        });
      });
    });

    describe('imperative actions & preventUnmountOnClose', () => {
      it('unmounts the menu when the unmount method is called', async () => {
        const user = userEvent.setup();
        let actions: { close: () => void; unmount: () => void } | undefined;
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            onMenuRef: (ref: { close: () => void; unmount: () => void }) => {
              actions = ref;
            },
            onOpenChange: (_open: boolean, details: MenuRootChangeEventDetails) => {
              details.preventUnmountOnClose();
            },
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        trigger.focus();
        await tick();
        await user.keyboard('{Enter}');
        await screen.findByRole('menu');

        await user.click(trigger);
        expect(screen.queryByRole('menu')).not.toBeNull();

        actions!.unmount();
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      });

      it('unmounts on a later normal close after a preventUnmountOnClose cycle and reopen', async () => {
        const user = userEvent.setup();
        let preventNextUnmount = true;
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            onOpenChange: (nextOpen: boolean, details: MenuRootChangeEventDetails) => {
              if (!nextOpen && preventNextUnmount) {
                preventNextUnmount = false;
                details.preventUnmountOnClose();
              }
            },
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);
        await screen.findByRole('menu');

        await user.click(trigger);
        await waitFor(() => expect(trigger).not.toHaveAttribute('data-popup-open'));
        expect(screen.queryByRole('menu')).not.toBeNull();

        await user.click(trigger);
        await waitFor(() => expect(trigger).toHaveAttribute('data-popup-open'));

        await user.click(trigger);
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
      });
    });
  });

  it('returns focus to the opener when a menu is opened programmatically', async () => {
    const user = userEvent.setup();
    render(MenuRootHost, { props: { scenario: 'programmatic-open' } });

    const opener = screen.getByRole('button', { name: 'Open menu programmatically' });
    await user.click(opener);
    await screen.findByRole('menu');

    await user.click(screen.getByRole('menuitem', { name: 'Close menu' }));
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(opener).toHaveFocus();
  });

  it('keeps the menu and dialog open when pressing Shift+Tab inside a nested dialog', async () => {
    const user = userEvent.setup();
    render(MenuRootHost, { props: { scenario: 'nested-dialog' } });

    await user.click(screen.getByTestId('menu-trigger'));
    await screen.findByTestId('menu-popup');

    await user.click(screen.getByTestId('dialog-trigger'));
    await screen.findByTestId('dialog-popup');

    const dialogButton = screen.getByTestId('dialog-button');
    dialogButton.focus();
    await tick();
    expect(dialogButton).toHaveFocus();

    await user.keyboard('{Shift>}{Tab}{/Shift}');
    await tick();

    expect(screen.getByTestId('menu-popup')).toBeInTheDocument();
    expect(screen.getByTestId('dialog-popup')).toBeInTheDocument();
  });

  it('keeps the parent submenu open after a third-level submenu closes due to sibling hover', async () => {
    render(MenuRootHost, {
      props: {
        scenario: 'standard',
        mode: 'contained',
        openOnHover: true,
        delay: 0,
        submenuDelay: 0,
      },
    });

    const trigger = screen.getByRole('button', { name: 'Toggle' });
    trigger.focus();
    await tick();

    await userEvent.hover(trigger);
    await screen.findByTestId('menu');

    await userEvent.hover(screen.getByRole('menuitem', { name: 'Item 4' }));
    await screen.findByTestId('submenu');

    await userEvent.hover(screen.getByRole('menuitem', { name: 'Item 4.3' }));
    await screen.findByTestId('nested-submenu');

    fireEvent.mouseMove(screen.getByRole('menuitem', { name: 'Item 4.2' }));
    await waitFor(() => expect(screen.queryByTestId('nested-submenu')).toBeNull());

    fireEvent.mouseLeave(screen.getByTestId('submenu'));
    expect(screen.getByTestId('submenu')).not.toBeNull();
  });

  it('does not leave a tabbable item after tabbing out of a keepMounted menu before close', async () => {
    const user = userEvent.setup();
    let actions: { close: () => void; unmount: () => void } | undefined;
    render(MenuRootHost, {
      props: {
        scenario: 'standard',
        mode: 'detached',
        modal: false,
        keepMounted: true,
        onMenuRef: (ref: { close: () => void; unmount: () => void }) => {
          actions = ref;
        },
      },
    });

    const trigger = screen.getByRole('button', { name: 'Toggle' });
    trigger.focus();
    await tick();
    await user.keyboard('{Enter}');

    const menuItem = await screen.findByTestId('item-1');
    await waitFor(() => expect(menuItem).toHaveFocus());
    expect(menuItem).toHaveAttribute('tabindex', '0');

    await user.tab();
    await waitFor(() => expect(screen.getByTestId('after')).toHaveFocus());

    actions!.close();
    await waitFor(() => expect(screen.getByTestId('menu')).not.toHaveAttribute('data-open'));
    expect(menuItem).toHaveAttribute('tabindex', '-1');
  });

  describe('prop: highlightItemOnHover', () => {
    it('highlights an item on mouse move by default', async () => {
      const onItemHighlighted = vi.fn();
      render(MenuRootHost, {
        props: { scenario: 'standard', open: true, onItemHighlighted },
      });

      const item2 = screen.getByTestId('item-2');
      fireEvent.mouseMove(item2);

      await waitFor(() => expect(item2).toHaveFocus());
      expect(onItemHighlighted).toHaveBeenLastCalledWith(item2, {
        reason: REASONS.pointer,
        label: 'Item 2',
        event: expect.any(Event),
      });
    });

    it('does not highlight items from mouse movement when disabled', async () => {
      render(MenuRootHost, {
        props: { scenario: 'standard', open: true, highlightItemOnHover: false },
      });

      const item2 = screen.getByTestId('item-2');
      fireEvent.mouseMove(item2);
      await tick();
      expect(item2).not.toHaveFocus();
    });

    it('does not highlight submenu triggers from mouse enter when disabled', async () => {
      render(MenuRootHost, {
        props: { scenario: 'standard', open: true, highlightItemOnHover: false },
      });

      const submenuTrigger = screen.getByTestId('submenu-trigger');
      fireEvent.mouseEnter(submenuTrigger);
      await tick();

      expect(submenuTrigger).not.toHaveAttribute('data-highlighted');
      expect(submenuTrigger).not.toHaveFocus();
    });
  });

  describe('prop: disabled', () => {
    it('marks items as disabled when controlled open', () => {
      render(MenuRootHost, {
        props: { scenario: 'disabled-all-items' },
      });

      expect(screen.getByTestId('item')).toHaveAttribute('data-disabled');
      expect(screen.getByTestId('checkbox-item')).toHaveAttribute('data-disabled');
      expect(screen.getByTestId('radio-item')).toHaveAttribute('data-disabled');
    });

    it('does not highlight items with text navigation when disabled', async () => {
      const user = userEvent.setup();
      render(MenuRootHost, {
        props: { scenario: 'standard', open: true, disabled: true },
      });

      const item1 = screen.getByTestId('item-1');
      const item2 = screen.getByTestId('item-2');
      item1.focus();
      await tick();

      await user.keyboard('i');
      await tick();
      expect(item2).not.toHaveAttribute('data-highlighted');
      expect(item2).not.toHaveFocus();
    });

    it('does not close or activate items when controlled open', async () => {
      const user = userEvent.setup();
      const handleOpenChange = vi.fn();
      const onItemClick = vi.fn();
      render(MenuRootHost, {
        props: { scenario: 'disabled-all-items', onItemClick, onOpenChange: handleOpenChange },
      });

      await user.click(screen.getByTestId('item'));
      expect(onItemClick).not.toHaveBeenCalled();
      expect(handleOpenChange).not.toHaveBeenCalled();
    });

    it('disables submenu triggers when controlled open', async () => {
      const user = userEvent.setup();
      render(MenuRootHost, {
        props: { scenario: 'disabled-all-items' },
      });

      const submenuTrigger = screen.getByTestId('submenu-trigger');
      expect(submenuTrigger).toHaveAttribute('data-disabled');

      await user.click(submenuTrigger);
      expect(screen.queryByTestId('submenu-popup')).toBeNull();
    });
  });

  describe('dynamic items', () => {
    it('skips removed items when navigating', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(MenuRootHost, { props: { scenario: 'dynamic-items' } });

      const trigger = screen.getByText('Toggle');
      trigger.focus();
      await tick();

      await user.keyboard('{ArrowDown}');
      await screen.findByRole('menu');
      await vi.advanceTimersByTimeAsync(10);

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');

      expect(screen.getByRole('menuitem', { name: 'Add to Library' })).toHaveFocus();
    });
  });

  describe('prop: onItemHighlighted', () => {
    it('passes the keydown event for keyboard highlights', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuRootHost, { props: { scenario: 'highlight-events', onItemHighlighted } });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      trigger.focus();
      await tick();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus());

      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());

      const details = onItemHighlighted.mock.lastCall?.[1];
      expect(details.reason).toBe(REASONS.keyboard);
      expect(details.event).toBeInstanceOf(KeyboardEvent);
      expect(details.event.key).toBe('ArrowDown');
    });

    it('passes the keydown event for typeahead highlights', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      render(MenuRootHost, { props: { scenario: 'highlight-events', onItemHighlighted } });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      trigger.focus();
      await tick();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus());

      await user.keyboard('t');
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());

      const details = onItemHighlighted.mock.lastCall?.[1];
      expect(details.reason).toBe(REASONS.keyboard);
      expect(details.event).toBeInstanceOf(KeyboardEvent);
      expect(details.event.key).toBe('t');
    });

    it('passes native mouse and pointer events for pointer highlights', async () => {
      const onItemHighlighted = vi.fn();
      render(MenuRootHost, { props: { scenario: 'highlight-events', onItemHighlighted } });

      fireEvent.click(screen.getByRole('button', { name: 'Toggle' }), { detail: 1 });
      const item = await screen.findByRole('menuitem', { name: 'Two' });
      const hoverEvent = new MouseEvent('mousemove', { bubbles: true });
      fireEvent(item, hoverEvent);

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(item, expect.anything());
      });
      const details = onItemHighlighted.mock.lastCall?.[1];
      expect(details.reason).toBe(REASONS.pointer);
      expect(details.event).toBe(hoverEvent);

      const leaveEvent = new PointerEvent('pointerout', {
        bubbles: true,
        pointerType: 'mouse',
      });
      fireEvent(item, leaveEvent);
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(
          undefined,
          expect.objectContaining({ reason: 'pointer', event: leaveEvent }),
        );
      });
    });

    it('passes the mouse event when a submenu trigger is hovered', async () => {
      const onItemHighlighted = vi.fn();
      render(MenuRootHost, { props: { scenario: 'highlight-events', onItemHighlighted } });

      fireEvent.click(screen.getByRole('button', { name: 'Toggle' }), { detail: 1 });
      const submenuTrigger = await screen.findByRole('menuitem', { name: 'Three' });
      fireEvent.mouseEnter(submenuTrigger);

      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(submenuTrigger, expect.anything());
      });
      const details = onItemHighlighted.mock.lastCall?.[1];
      expect(details.reason).toBe(REASONS.pointer);
      expect(details.event).toBeInstanceOf(MouseEvent);
    });

    it('reports highlights correctly after onItemHighlighted is removed and added back', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      const { rerender } = render(MenuRootHost, {
        props: { scenario: 'highlight-events', onItemHighlighted },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      trigger.focus();
      await tick();
      await user.keyboard('{Enter}');
      const one = screen.getByRole('menuitem', { name: 'One' });
      const two = screen.getByRole('menuitem', { name: 'Two' });
      await waitFor(() => expect(one).toHaveFocus());

      await rerender({ scenario: 'highlight-events', onItemHighlighted: undefined });
      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(two).toHaveFocus());

      await rerender({ scenario: 'highlight-events', onItemHighlighted });
      onItemHighlighted.mockClear();
      await user.keyboard('{ArrowUp}');
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(
          one,
          expect.objectContaining({ reason: REASONS.keyboard }),
        );
      });
    });

    it('reports clearing a highlight made before onItemHighlighted was added', async () => {
      const user = userEvent.setup();
      const onItemHighlighted = vi.fn();
      const { rerender } = render(MenuRootHost, {
        props: { scenario: 'highlight-events' },
      });

      await user.click(screen.getByRole('button', { name: 'Toggle' }));
      const one = await screen.findByRole('menuitem', { name: 'One' });
      await user.hover(one);
      await waitFor(() => expect(one).toHaveAttribute('data-highlighted'));

      await rerender({ scenario: 'highlight-events', onItemHighlighted });
      await user.unhover(one);
      await waitFor(() => {
        expect(onItemHighlighted).toHaveBeenLastCalledWith(
          undefined,
          expect.objectContaining({ reason: REASONS.pointer }),
        );
      });
    });
  });
});
