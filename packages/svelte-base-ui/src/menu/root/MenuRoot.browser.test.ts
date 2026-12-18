import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import rtlUserEvent from '@testing-library/user-event';
import { userEvent } from 'vitest/browser';
import { REASONS } from '../../internals/reasons.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import MenuRootHost from '../__fixtures__/MenuRootHost.svelte';

async function waitMs(ms: number) {
  const timeout = Timeout.create();
  await new Promise<void>((resolve) => {
    timeout.start(ms, resolve);
  });
}

async function waitSingleFrame() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function isScrollLocked(doc: Document): boolean {
  const html = doc.documentElement;
  const body = doc.body;
  return (
    html.style.overflow === 'hidden' ||
    body.style.overflow === 'hidden' ||
    html.style.overflowY === 'hidden' ||
    body.style.overflowY === 'hidden' ||
    body.style.position === 'fixed' ||
    doc.querySelector('[data-base-ui-scroll-lock]') !== null
  );
}

describe('<Menu.Root /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
    await waitFor(() => {
      expect(isScrollLocked(document)).toBe(false);
    });
  });

  describe('hover opening', () => {
    it('stays open while the pointer crosses the gap from the trigger to the popup', async () => {
      render(MenuRootHost, { props: { scenario: 'hover-gap' } });

      const trigger = screen.getByTestId('trigger');
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
      fireEvent.mouseEnter(trigger);
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
      });
      await waitSingleFrame();
      await waitSingleFrame();

      const triggerRect = trigger.getBoundingClientRect();
      const item = screen.getByTestId('item');
      const itemRect = item.getBoundingClientRect();
      expect(itemRect.top - triggerRect.bottom).toBeGreaterThanOrEqual(20);
      const x = Math.min(triggerRect.right, itemRect.right) - 5;

      fireEvent.mouseLeave(trigger, {
        clientX: x,
        clientY: triggerRect.bottom + 1,
        relatedTarget: document.body,
      });
      for (let y = triggerRect.bottom + 4; y < itemRect.top; y += 4) {
        fireEvent.mouseMove(document.body, { clientX: x, clientY: y });
      }
      fireEvent.pointerEnter(item, { pointerType: 'mouse' });
      fireEvent.mouseEnter(item, { clientX: x, clientY: itemRect.top + 2 });
      await waitSingleFrame();
      await waitSingleFrame();

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('popup')).toBeVisible();
    });
  });

  describe('screen reader press opening', () => {
    it.each([
      { name: 'a zero-size press', init: { width: 0, height: 0 } },
      { name: "Chrome's 1x1 pressureless press", init: { width: 1, height: 1, pressure: 0 } },
    ])('moves focus to the first item after a screen reader $name', async ({ init }) => {
      render(MenuRootHost, { props: { scenario: 'screen-reader-open' } });
      const trigger = screen.getByTestId('trigger');

      fireEvent.pointerDown(trigger, { pointerType: 'mouse', buttons: 0, ...init });
      fireEvent.mouseDown(trigger, { detail: 1 });
      fireEvent.pointerUp(trigger, { pointerType: 'mouse', ...init });
      fireEvent.mouseUp(trigger, { detail: 1 });
      fireEvent.click(trigger, { detail: 1 });

      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
      });
    });
  });

  describe('BONUS CHECK: Menu nested inside non-modal Popover', () => {
    it('moves focus to the next element when tabbing out of a nested menu inside a non-modal popover', async () => {
      render(MenuRootHost, { props: { scenario: 'popover-nested-menu-tab' } });

      await userEvent.click(screen.getByRole('button', { name: 'Menu' }));

      const menu = await screen.findByRole('menu');
      await waitFor(() => {
        expect(menu).toHaveFocus();
      });

      await userEvent.tab();

      await waitFor(() => {
        expect(screen.getByTestId('after')).toHaveFocus();
      });
      await waitFor(() => {
        expect(screen.queryByRole('menu')).toBeNull();
      });
      expect(screen.getByTestId('popover-popup')).toBeVisible();
    });
  });

  describe.each([
    { name: 'contained triggers', mode: 'contained' as const },
    { name: 'detached triggers', mode: 'detached' as const },
  ])('when using $name', ({ mode }) => {
    it('navigates across grouped items with arrow keys and text', async () => {
      render(MenuRootHost, { props: { scenario: 'grouped', mode } });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      trigger.focus();
      await userEvent.keyboard('{Enter}');

      const apple = screen.getByRole('menuitem', { name: 'Apple' });
      const banana = screen.getByRole('menuitem', { name: 'Banana' });
      const cherry = screen.getByRole('menuitem', { name: 'Cherry' });

      await waitFor(() => expect(apple).toHaveFocus());
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(banana).toHaveFocus());
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(cherry).toHaveFocus());

      apple.focus();
      await userEvent.keyboard('c');
      await waitFor(() => expect(cherry).toHaveFocus());
    });

    it('skips items hidden with CSS during keyboard navigation', async () => {
      render(MenuRootHost, { props: { scenario: 'css-hidden-items', mode } });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      trigger.focus();
      await userEvent.keyboard('{Enter}');

      const hiddenItem = screen.getByTestId('item-1');
      const item2 = screen.getByTestId('item-2');
      const item3 = screen.getByTestId('item-3');

      await waitFor(() => expect(item2).toHaveFocus());
      expect(hiddenItem).toHaveAttribute('tabindex', '-1');

      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(item3).toHaveFocus());

      await userEvent.keyboard('{ArrowUp}');
      await waitFor(() => expect(item2).toHaveFocus());
    });

    describe('text navigation', () => {
      it('changes the highlighted item', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-basic', mode } });

        const items = screen.getAllByRole('menuitem');
        items[0].focus();

        await userEvent.keyboard('c');
        await waitFor(() => expect(screen.getByText('Ca')).toHaveFocus());
        expect(screen.getByText('Ca')).toHaveAttribute('tabindex', '0');

        await userEvent.keyboard('d');
        await waitFor(() => expect(screen.getByText('Cd')).toHaveFocus());
        expect(screen.getByText('Cd')).toHaveAttribute('tabindex', '0');
      });

      it('skips items hidden with CSS in text navigation', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-hidden', mode } });

        const hiddenItem = screen.getByTestId('item-hidden');
        const apricotItem = screen.getByTestId('item-apricot');
        const bananaItem = screen.getByTestId('item-banana');

        bananaItem.focus();
        await userEvent.keyboard('a');
        await waitFor(() => expect(apricotItem).toHaveFocus());
        expect(hiddenItem).toHaveAttribute('tabindex', '-1');
      });

      it('skips natively disabled items in text navigation', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-natively-disabled', mode } });

        const appleItem = screen.getByText('Apple');
        const bananaItem = screen.getByTestId('item-banana');
        const blueberryItem = screen.getByTestId('item-blueberry');

        appleItem.focus();
        await userEvent.keyboard('b');
        await waitFor(() => expect(blueberryItem).toHaveFocus());
        expect(bananaItem).toHaveAttribute('tabindex', '-1');
        expect(bananaItem).not.toHaveAttribute('data-highlighted');
      });

      it('navigates to options with diacritic characters', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-diacritics', mode } });

        const items = screen.getAllByRole('menuitem');
        items[0].focus();

        await userEvent.keyboard('b');
        await waitFor(() => expect(screen.getByText('Ba')).toHaveFocus());

        fireEvent.keyDown(document.activeElement!, { key: 'ą' });
        await waitFor(() => expect(screen.getByText('Bą')).toHaveFocus());
      });

      it('navigates to options that begin with diacritic characters', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-diacritics-start', mode } });

        const items = screen.getAllByRole('menuitem');
        items[0].focus();

        fireEvent.keyDown(document.activeElement!, { key: 'ą' });
        await waitFor(() => expect(screen.getByText('ąa')).toHaveFocus());
      });

      it('does not trigger onclick when Space is pressed during text navigation', async () => {
        const onItemClick = vi.fn();
        render(MenuRootHost, {
          props: { scenario: 'typeahead-space-item', mode, onItemClick },
        });

        const items = screen.getAllByRole('menuitem');
        items[0].focus();

        await userEvent.keyboard('Item T');
        expect(onItemClick).not.toHaveBeenCalled();
        await waitFor(() => expect(items[1]).toHaveFocus());
      });

      it('does not open a submenu when pressing Space during a typeahead session', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-space-submenu', mode } });

        await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
        const submenuTrigger = screen.getByTestId('submenu-trigger');
        submenuTrigger.focus();
        await waitFor(() => expect(submenuTrigger).toHaveFocus());

        await userEvent.keyboard('Add to p');
        await waitFor(() => expect(submenuTrigger).toHaveFocus());

        await userEvent.keyboard(' ');
        expect(screen.queryByTestId('submenu')).toBeNull();
      });

      it('matches "Item 2" after "Item " currently matches "Item 1"', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-space-numeric', mode } });

        const item1 = screen.getByRole('menuitem', { name: 'Item 1' });
        const item2 = screen.getByTestId('item-2');
        item1.focus();

        await userEvent.keyboard('Item 2');
        await waitFor(() => expect(item2).toHaveFocus());
      });

      it('matches a submenu trigger label after a space + numeric suffix', async () => {
        render(MenuRootHost, { props: { scenario: 'typeahead-space-numeric-submenu', mode } });

        const item1 = screen.getByRole('menuitem', { name: 'Item 1' });
        const submenuTrigger = screen.getByTestId('submenu-trigger');
        item1.focus();

        await userEvent.keyboard('Item 2');
        await waitFor(() => expect(submenuTrigger).toHaveFocus());
        expect(screen.queryByTestId('submenu')).toBeNull();
      });
    });

    describe('nested menus orientation & focus', () => {
      it.each([
        { orientation: 'vertical', direction: 'ltr', openKey: 'ArrowRight', closeKey: 'ArrowLeft' },
        { orientation: 'vertical', direction: 'rtl', openKey: 'ArrowLeft', closeKey: 'ArrowRight' },
        { orientation: 'horizontal', direction: 'ltr', openKey: 'ArrowDown', closeKey: 'ArrowUp' },
        { orientation: 'horizontal', direction: 'rtl', openKey: 'ArrowDown', closeKey: 'ArrowUp' },
      ] as const)(
        'opens a nested menu of a $orientation $direction menu with $openKey and closes it with $closeKey',
        async ({ orientation, direction, openKey, closeKey }) => {
          render(MenuRootHost, {
            props: {
              scenario: 'standard',
              mode,
              open: true,
              orientation,
              direction,
            },
          });

          const submenuTrigger = screen.getByTestId('submenu-trigger');
          submenuTrigger.focus();
          await waitFor(() => expect(submenuTrigger).toHaveFocus());

          await userEvent.keyboard(`{${openKey}}`);
          await screen.findByTestId('submenu');

          const submenuItem1 = screen.getByTestId('item-4_1');
          await waitFor(() => expect(submenuItem1).toHaveFocus());

          await userEvent.keyboard(`{${closeKey}}`);
          await waitFor(() => expect(screen.queryByTestId('submenu')).toBeNull());
          expect(submenuTrigger).toHaveFocus();
        },
      );

      it('calls onOpenChange with false exactly once per menu when a submenu item is clicked', async () => {
        const rootOnOpenChange = vi.fn();
        const submenuOnOpenChange = vi.fn();
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            onOpenChange: rootOnOpenChange,
            onSubmenuOpenChange: submenuOnOpenChange,
            submenuDelay: 0,
            submenuCloseDelay: 50,
          },
        });

        await userEvent.click(screen.getByRole('button', { name: 'Toggle' }));
        await screen.findByTestId('menu');

        const submenuTrigger = await screen.findByTestId('submenu-trigger');
        await userEvent.hover(submenuTrigger);
        await screen.findByTestId('submenu');

        fireEvent.mouseLeave(submenuTrigger);
        fireEvent.click(screen.getByTestId('item-4_1'));

        await waitFor(() => expect(screen.queryByTestId('menu')).toBeNull());
        await waitMs(100);

        const rootCloseCalls = rootOnOpenChange.mock.calls.filter((args) => args[0] === false);
        const submenuCloseCalls = submenuOnOpenChange.mock.calls.filter(
          (args) => args[0] === false,
        );
        const staleHoverCloseCalls = submenuCloseCalls.filter(
          (args) => args[1].reason === REASONS.triggerHover,
        );
        expect(rootCloseCalls).toHaveLength(1);
        expect(submenuCloseCalls).toHaveLength(1);
        expect(staleHoverCloseCalls).toHaveLength(0);
      });

      it('returns focus to submenu triggers when closing nested menus', async () => {
        render(MenuRootHost, { props: { scenario: 'standard', mode } });

        await userEvent.click(screen.getByRole('button', { name: 'Toggle' }));
        const menu = await screen.findByTestId('menu');
        await waitFor(() => expect(menu).toHaveFocus());

        await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
        const submenuTrigger = await screen.findByTestId('submenu-trigger');
        await waitFor(() => expect(submenuTrigger).toHaveFocus());

        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(screen.getByTestId('item-4_1')).toHaveFocus());

        await userEvent.keyboard('{ArrowDown}{ArrowDown}');
        const nestedSubmenuTrigger = await screen.findByTestId('nested-submenu-trigger');
        await waitFor(() => expect(nestedSubmenuTrigger).toHaveFocus());

        await userEvent.keyboard('{ArrowRight}');
        await screen.findByTestId('nested-submenu');
        await waitFor(() => expect(screen.getByTestId('item-4_3_1')).toHaveFocus());

        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(screen.queryByTestId('nested-submenu')).toBeNull());
        expect(nestedSubmenuTrigger).toHaveFocus();

        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(screen.queryByTestId('submenu')).toBeNull());
        expect(submenuTrigger).toHaveFocus();
      });
    });

    describe('focus & exit transitions', () => {
      it('focuses the trigger after Escape when the closing menu receives mouseleave', async () => {
        globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
        render(MenuRootHost, {
          props: { scenario: 'escape-mouseleave-transition', mode },
        });

        const button = screen.getByRole('button', { name: 'Toggle' });
        await userEvent.click(button);

        const firstItem = await screen.findByTestId('item-1');
        await userEvent.hover(firstItem);
        await waitFor(() => expect(firstItem).toHaveFocus());

        const user = rtlUserEvent.setup();
        await user.keyboard('{Escape}');
        fireEvent.mouseLeave(screen.getByTestId('menu-positioner'), {
          relatedTarget: document.body,
        });

        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(button).toHaveFocus();
      });

      it('focuses the trigger after the menu is closed but not unmounted', async () => {
        render(MenuRootHost, {
          props: { scenario: 'standard', mode, keepMounted: true },
        });

        const button = screen.getByRole('button', { name: 'Toggle' });
        await userEvent.click(button);

        const menuItems = await screen.findAllByRole('menuitem');
        await userEvent.click(menuItems[0]);

        await waitFor(() => expect(button).toHaveFocus());
      });
    });

    describe('scroll locking', () => {
      it('does not apply scroll lock when opened via touch', async () => {
        render(MenuRootHost, { props: { scenario: 'standard', mode, modal: true } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        fireEvent.pointerDown(trigger, { pointerType: 'touch' });
        fireEvent.mouseDown(trigger);

        const menu = await screen.findByRole('menu');
        expect(isScrollLocked(menu.ownerDocument)).toBe(false);
      });

      it('applies scroll lock when opened via mouse', async () => {
        render(MenuRootHost, { props: { scenario: 'standard', mode, modal: true } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await userEvent.click(trigger);
        await screen.findByRole('menu');

        await waitFor(() => expect(isScrollLocked(trigger.ownerDocument)).toBe(true));
      });
    });

    describe('mouse drag-release interaction', () => {
      it('triggers a menu item and closes the menu on click, drag, release', async () => {
        const openChangeSpy = vi.fn();
        const clickSpy = vi.fn();
        render(MenuRootHost, {
          props: {
            scenario: 'standard',
            mode,
            onOpenChange: openChangeSpy,
            onItemClick: clickSpy,
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        fireEvent.mouseDown(trigger);
        await screen.findByTestId('menu');

        await waitMs(200);

        const item1 = screen.getByTestId('item-1');
        fireEvent.mouseUp(item1);

        await waitFor(() => expect(screen.queryByTestId('menu')).toBeNull());
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(openChangeSpy).toHaveBeenCalledTimes(2);
        expect(openChangeSpy.mock.calls[0]?.[0]).toBe(true);
        expect(openChangeSpy.mock.lastCall?.[0]).toBe(false);
        expect(openChangeSpy.mock.lastCall?.[1]?.reason).toBe(REASONS.itemPress);
        expect((openChangeSpy.mock.lastCall?.[1]?.event as MouseEvent).detail).toBe(1);
      });
    });
  });

  describe('touch scroll lock viewport width', () => {
    it('applies scroll lock when a touch-opened popup covers the viewport width', async () => {
      render(MenuRootHost, {
        props: {
          scenario: 'standard',
          modal: true,
          positionerStyle: 'width: calc(100vw - 10px)',
        },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      fireEvent.pointerDown(trigger, { pointerType: 'touch' });
      fireEvent.mouseDown(trigger);

      const menu = await screen.findByRole('menu');
      await waitFor(() => expect(isScrollLocked(menu.ownerDocument)).toBe(true));
    });

    it('does not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
      render(MenuRootHost, {
        props: {
          scenario: 'standard',
          modal: true,
          positionerStyle: 'width: 240px',
        },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      fireEvent.pointerDown(trigger, { pointerType: 'touch' });
      fireEvent.mouseDown(trigger);

      const menu = await screen.findByRole('menu');
      await waitSingleFrame();
      expect(isScrollLocked(menu.ownerDocument)).toBe(false);
    });
  });

  it('keeps focus in a nested alert dialog popup when the pointer leaves the triggering menu item', async () => {
    render(MenuRootHost, { props: { scenario: 'nested-alert-dialog' } });

    await userEvent.click(screen.getByTestId('menu-trigger'));
    const alertDialogTrigger = await screen.findByTestId('alert-dialog-trigger');
    await userEvent.click(alertDialogTrigger);

    const menuPopup = screen.getByTestId('menu-popup');
    const alertDialogPopup = await screen.findByTestId('alert-dialog-popup');

    await waitFor(() => {
      expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
    });

    fireEvent.pointerLeave(alertDialogTrigger, {
      pointerType: 'mouse',
      relatedTarget: document.body,
    });

    await waitFor(() => {
      expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
    });
    expect(menuPopup.contains(document.activeElement)).toBe(false);
  });

  it('closes the menu on click, drag outside, release', async () => {
    const openChangeSpy = vi.fn();
    render(MenuRootHost, {
      props: { scenario: 'drag-outside-release', onOpenChange: openChangeSpy },
    });

    const trigger = screen.getByRole('button', { name: 'Toggle' });
    const outside = screen.getByTestId('outside');

    const triggerRect = trigger.getBoundingClientRect();
    const outsideRect = outside.getBoundingClientRect();

    fireEvent.mouseDown(trigger, {
      button: 0,
      clientX: triggerRect.left + triggerRect.width / 2,
      clientY: triggerRect.top + triggerRect.height / 2,
    });
    await screen.findByTestId('menu');

    fireEvent.mouseMove(outside, {
      clientX: outsideRect.left + outsideRect.width / 2,
      clientY: outsideRect.top + outsideRect.height / 2,
    });
    fireEvent.mouseUp(outside, {
      button: 0,
      clientX: outsideRect.left + outsideRect.width / 2,
      clientY: outsideRect.top + outsideRect.height / 2,
    });

    await waitFor(() => {
      expect(screen.queryByTestId('menu')).toBeNull();
    });

    expect(openChangeSpy).toHaveBeenCalledTimes(2);
    expect(openChangeSpy.mock.calls[0]?.[0]).toBe(true);
    expect(openChangeSpy.mock.lastCall?.[0]).toBe(false);
    expect(openChangeSpy.mock.lastCall?.[1]?.reason).toBe(REASONS.cancelOpen);
  });

  it('keeps the dialog open after a press-drag-release activation', async () => {
    const dialogOpenChangeSpy = vi.fn();
    render(MenuRootHost, {
      props: { scenario: 'drag-release-dialog', onOpenChange: dialogOpenChangeSpy },
    });

    const trigger = screen.getByRole('button', { name: 'Open menu' });
    const triggerRect = trigger.getBoundingClientRect();
    fireEvent.mouseDown(trigger, {
      button: 0,
      clientX: triggerRect.left + triggerRect.width / 2,
      clientY: triggerRect.top + triggerRect.height / 2,
    });

    const item = await screen.findByRole('menuitem', { name: 'Open dialog' });
    // Legitimate component 200ms drag-release arming delay
    await waitMs(220);

    const itemRect = item.getBoundingClientRect();
    fireEvent.mouseUp(item, {
      button: 0,
      clientX: itemRect.left + itemRect.width / 2,
      clientY: itemRect.top + itemRect.height / 2,
    });

    await waitFor(() => {
      expect(screen.getByTestId('dialog-popup')).toBeVisible();
    });
    await waitSingleFrame();
    expect(screen.getByTestId('dialog-popup')).toBeVisible();
    expect(dialogOpenChangeSpy.mock.calls.filter(([open]) => open === false)).toHaveLength(0);
  });

  it('keeps pending focus in a nested dialog when the pointer leaves the triggering menu item', async () => {
    render(MenuRootHost, { props: { scenario: 'nested-dialog-pointer-leave' } });

    await userEvent.click(screen.getByTestId('menu-trigger'));

    const dialogTrigger = await screen.findByTestId('dialog-trigger');
    fireEvent.click(dialogTrigger);
    await waitSingleFrame();
    fireEvent.pointerLeave(dialogTrigger, {
      pointerType: 'mouse',
      relatedTarget: document.body,
    });

    const dialogClose = await screen.findByTestId('dialog-close');
    await waitFor(() => {
      expect(dialogClose).toHaveFocus();
    });
    expect(screen.getByTestId('menu-popup').contains(document.activeElement)).toBe(false);
  });
});
