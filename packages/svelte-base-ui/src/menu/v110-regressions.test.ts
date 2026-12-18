import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { REASONS } from '../internals/reasons.js';
import MenuV110Host from './__fixtures__/MenuV110Host.svelte';

describe('Menu / Menubar v1.10.0 regressions', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    vi.useRealTimers();
    cleanup();
  });

  describe('#5964: filterable menu arrow-key open initial highlight', () => {
    it.each([
      { key: 'ArrowDown', position: 'first', name: 'Rename', autoHighlight: false as const },
      { key: 'ArrowUp', position: 'last', name: 'Delete', autoHighlight: false as const },
      { key: 'ArrowUp', position: 'last', name: 'Delete', autoHighlight: 'always' as const },
    ])(
      'highlights the $position enabled action when $key opens the menu (autoHighlight=$autoHighlight)',
      async ({ key, name, autoHighlight }) => {
        const user = userEvent.setup();
        render(MenuV110Host, { props: { scenario: 'filter-arrow-open', autoHighlight } });

        const trigger = screen.getByRole('button', { name: 'Actions' });
        trigger.focus();
        await user.keyboard(`[${key}]`);

        const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
        const item = screen.getByRole('menuitem', { name });
        await waitFor(() => expect(input).toHaveFocus());
        await waitFor(() => {
          expect(input).toHaveAttribute('aria-activedescendant', item.id);
        });
      },
    );
  });

  describe('#5966: keep filter query until popup finishes closing', () => {
    it('retains query during exit animation and clears once popup unmounts', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      let finishExit!: () => void;
      const exitFinished = new Promise<void>((resolve) => {
        finishExit = resolve;
      });
      const onValueChange = vi.fn();

      const user = userEvent.setup();
      render(MenuV110Host, {
        props: {
          scenario: 'filter-close-query',
          controlledOpen: true,
          filterValue: '',
          onValueChange,
        },
      });

      const input = await screen.findByRole<HTMLInputElement>('searchbox', {
        name: 'Filter actions',
      });
      const popup = screen.getByTestId('popup');
      await user.click(input);
      await user.keyboard('ren');
      expect(input.value).toBe('ren');
      expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBe(null);

      Object.defineProperty(popup, 'getAnimations', {
        value: () => [{ finished: exitFinished }],
        configurable: true,
      });

      onValueChange.mockClear();
      await user.keyboard('{Escape}');
      await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

      // Query stays intact while animating out
      expect(input.value).toBe('ren');
      expect(onValueChange).not.toHaveBeenCalled();

      // Finish exit animation -> popup unmounts and reset settles
      finishExit();
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
      expect(onValueChange).toHaveBeenCalledWith(
        '',
        expect.objectContaining({ reason: REASONS.popupClose }),
      );
    });
  });

  describe('#6401: reset filter input keyboard modality on reopen', () => {
    it('keeps the input highlighted on a pointer open after keyboard interaction', async () => {
      const user = userEvent.setup();
      render(MenuV110Host, { props: { scenario: 'filter-modality' } });

      const trigger = screen.getByRole('button', { name: 'Actions' });

      await user.click(trigger);
      const input = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => expect(input).toHaveFocus());
      await waitFor(() => {
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Rename' }).id,
        );
      });
      expect(input).toHaveAttribute('data-highlighted');

      await user.keyboard('[ArrowDown]');
      expect(input).not.toHaveAttribute('data-highlighted');

      await user.keyboard('[Escape]');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));

      await user.click(trigger);
      const reopenedInput = await screen.findByRole('searchbox', { name: 'Filter actions' });
      await waitFor(() => expect(reopenedInput).toHaveFocus());
      await waitFor(() => {
        expect(reopenedInput).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('menuitem', { name: 'Rename' }).id,
        );
      });
      expect(reopenedInput).toHaveAttribute('data-highlighted');
    });
  });

  describe('#5997: Space and caret-aware Left/Right in filterable menu', () => {
    it('activates highlighted item on Space when input is empty, blocks without highlight, types when non-empty', async () => {
      const onRenameClick = vi.fn();
      const user = userEvent.setup();
      const r1 = render(MenuV110Host, {
        props: { scenario: 'filter-space', onRenameClick },
      });

      const input1 = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Filter actions' });
      await user.click(input1);
      // Empty + no highlight -> blocked
      await user.keyboard(' ');
      expect(input1.value).toBe('');
      expect(onRenameClick).not.toHaveBeenCalled();
      expect(screen.getByRole('menu')).not.toBe(null);

      // Empty + highlighted -> activates item
      await user.keyboard('[ArrowDown]');
      await user.keyboard(' ');
      expect(onRenameClick).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByRole('menu')).toBe(null));
      r1.unmount();

      // Non-empty + highlighted -> types space
      const onRenameClick2 = vi.fn();
      render(MenuV110Host, { props: { scenario: 'filter-space', onRenameClick: onRenameClick2 } });
      const input2 = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Filter actions' });
      await user.click(input2);
      await user.keyboard('re[ArrowDown]');
      await user.keyboard(' ');
      expect(input2.value).toBe('re ');
      expect(onRenameClick2).not.toHaveBeenCalled();
    });

    it('opens submenu with ArrowRight only when caret is at end of query', async () => {
      const user = userEvent.setup();
      render(MenuV110Host, { props: { scenario: 'filter-submenu-caret', direction: 'ltr' } });

      const input = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Filter actions' });
      await user.click(input);
      await user.keyboard('move[ArrowDown]');

      // Caret in middle -> ArrowRight moves caret, does not open submenu
      input.setSelectionRange(1, 1);
      await user.keyboard('[ArrowRight]');
      expect(screen.queryByRole('searchbox', { name: 'Filter folders' })).toBe(null);

      // Caret at end -> ArrowRight opens submenu
      input.setSelectionRange(4, 4);
      await user.keyboard('[ArrowRight]');
      expect(await screen.findByRole('searchbox', { name: 'Filter folders' })).toBeInTheDocument();
    });
  });

  describe('#5931: focus list items before click activation', () => {
    it.each([{ press: 'mouse' }, { press: 'Enter' }] as const)(
      'preserves focus moved by onClick after $press activation',
      async ({ press }) => {
        const user = userEvent.setup();
        render(MenuV110Host, { props: { scenario: 'item-onclick-focus' } });

        await user.click(screen.getByRole('button', { name: 'Open' }));
        const item = screen.getByRole('menuitem', { name: 'Focus editor' });
        const editor = screen.getByRole('textbox', { name: 'Editor' });
        expect(editor).not.toHaveFocus();

        if (press === 'Enter') {
          item.focus();
          await user.keyboard('{Enter}');
        } else {
          await user.click(item);
        }

        await waitFor(() => expect(screen.queryByRole('menuitem')).toBe(null));
        expect(editor).toHaveFocus();
      },
    );

    it('continues arrow navigation from a checkbox item selected by drag release', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(MenuV110Host, { props: { scenario: 'item-drag-checkbox' } });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      await fireEvent.mouseDown(trigger);

      const checkboxItem = await screen.findByRole('menuitemcheckbox', { name: 'Two' });
      const thirdItem = screen.getByRole('menuitem', { name: 'Three' });

      vi.advanceTimersByTime(250);
      await fireEvent.mouseUp(checkboxItem);

      await waitFor(() => {
        expect(checkboxItem).toHaveAttribute('aria-checked', 'true');
      });
      expect(checkboxItem).toHaveFocus();
      expect(screen.getByRole('menu')).toBeInTheDocument();

      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(thirdItem).toHaveFocus();
      });
    });

    it('focuses a disabled item on drag release without activating it', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const onDisabledClick = vi.fn();
      render(MenuV110Host, { props: { scenario: 'item-drag-disabled', onDisabledClick } });

      await fireEvent.mouseDown(screen.getByRole('button', { name: 'Toggle' }));
      const disabledItem = await screen.findByRole('menuitem', { name: 'Two' });

      vi.advanceTimersByTime(250);
      await fireEvent.mouseUp(disabledItem);
      await tick();

      expect(disabledItem).toHaveFocus();
      expect(onDisabledClick).not.toHaveBeenCalled();
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });
  });

  describe('#6550: keep Menubar trigger behavior clean', () => {
    it('allows a composed menubar trigger to prevent a press without losing its tab stop', async () => {
      const onOpenChange = vi.fn();
      let prevent = true;
      let triggerEl: HTMLElement | null = null;
      let renderEl: HTMLElement | null = null;

      const user = userEvent.setup();
      render(MenuV110Host, {
        props: {
          scenario: 'menubar-composed-prevent',
          onOpenChange,
          preventMenubarMouseDown: () => prevent,
          onTriggerRef: (el: HTMLElement | null) => {
            triggerEl = el;
          },
          onRenderRef: (el: HTMLElement | null) => {
            renderEl = el;
          },
        },
      });

      const trigger = screen.getByRole('menuitem', { name: 'File' });
      expect(triggerEl).toBe(trigger);
      expect(renderEl).toBe(trigger);
      expect(trigger).toHaveAttribute('tabindex', '0');

      await user.click(trigger);
      await tick();
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(trigger).toHaveAttribute('tabindex', '0');

      prevent = false;
      await user.click(trigger);
      expect(await screen.findByRole('menu')).toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(triggerEl).toBe(trigger);
    });
  });

  describe('#5957: mark arrow-key open and close as instant', () => {
    it('sets data-instant on Menu.Popup for arrow-key open and close, and absent on mouse click', async () => {
      const user = userEvent.setup();
      const r1 = render(MenuV110Host, { props: { scenario: 'popup-data-instant' } });
      await user.click(screen.getByRole('button', { name: 'Open' }));
      expect(await screen.findByTestId('popup')).not.toHaveAttribute('data-instant');
      r1.unmount();

      const r2 = render(MenuV110Host, { props: { scenario: 'popup-data-instant' } });
      const trigger = screen.getByRole('button', { name: 'Open' });
      trigger.focus();
      await user.keyboard('[ArrowDown]');
      expect(await screen.findByTestId('popup')).toHaveAttribute('data-instant', 'click');
      r2.unmount();

      render(MenuV110Host, {
        props: { scenario: 'popup-data-instant', keepSubmenuMounted: true },
      });
      await user.click(screen.getByRole('button', { name: 'Open' }));
      const submenuTrigger = await screen.findByTestId('submenu-trigger');
      await user.keyboard('[ArrowDown][ArrowDown]');
      await waitFor(() => expect(submenuTrigger).toHaveFocus());
      await user.keyboard('[ArrowRight]');
      const submenuPopup = screen.getByTestId('submenu-popup');
      await waitFor(() => expect(submenuPopup).toHaveAttribute('data-open'));
      expect(submenuPopup).toHaveAttribute('data-instant', 'click');

      await user.keyboard('[ArrowLeft]');
      await waitFor(() => expect(submenuPopup).toHaveAttribute('data-closed'));
      expect(submenuPopup).toHaveAttribute('data-instant', 'dismiss');
    });

    it('keeps group instant type when a contained menubar menu opens with ArrowDown', async () => {
      const user = userEvent.setup();
      render(MenuV110Host, { props: { scenario: 'menubar-instant-arrow' } });

      const fileTrigger = screen.getByTestId('file-trigger');
      fileTrigger.focus();
      await user.keyboard('{ArrowDown}');

      const fileMenu = await screen.findByTestId('file-menu');
      expect(fileMenu).toHaveAttribute('data-instant', 'group');
    });
  });

  describe('#6465: enable trigger in commit that re-enables root', () => {
    it.each([
      { name: 'attached', scenario: 'enable-root-sync' as const },
      { name: 'detached', scenario: 'enable-root-detached' as const },
    ])('enables $name trigger synchronously when root is re-enabled', async ({ scenario }) => {
      const disabledInEffect: boolean[] = [];
      const user = userEvent.setup();
      render(MenuV110Host, {
        props: {
          scenario,
          onEffectDisabledCheck: (d: boolean) => disabledInEffect.push(d),
        },
      });

      const trigger = screen.getByRole('button', { name: 'Open' });
      expect(trigger).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'enable' }));
      expect(disabledInEffect).toEqual([false]);
      expect(trigger).toHaveFocus();
    });
  });

  describe('#6070: composite ignores keys from portaled popups', () => {
    it.each([
      { name: 'outside', portalInsideToolbar: false },
      { name: 'inside', portalInsideToolbar: true },
    ])(
      'does not move toolbar focus with arrow keys pressed inside menu (portal $name toolbar)',
      async ({ portalInsideToolbar }) => {
        const onParentKeyDown = vi.fn();
        const user = userEvent.setup();
        render(MenuV110Host, {
          props: { scenario: 'toolbar-composite', portalInsideToolbar, onParentKeyDown },
        });

        await user.keyboard('[Tab]');
        expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
        await user.keyboard('[ArrowRight]');
        const trigger = screen.getByRole('button', { name: 'Open' });
        await waitFor(() => expect(trigger).toHaveFocus());

        await user.keyboard('[Enter]');
        const item = await screen.findByRole('menuitem', { name: 'Item' });
        await waitFor(() => expect(item).toHaveFocus());

        onParentKeyDown.mockClear();
        await user.keyboard('[ArrowRight]');
        await tick();

        expect(item).toHaveFocus();
        expect(screen.getByRole('button', { name: 'Last' })).not.toHaveFocus();
      },
    );

    it('does not move toggle group focus with arrow keys pressed inside the menu', async () => {
      const user = userEvent.setup();
      render(MenuV110Host, { props: { scenario: 'togglegroup-composite' } });

      await user.keyboard('[Tab]');
      expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
      await user.keyboard('[ArrowRight]');
      const trigger = screen.getByRole('button', { name: 'Open' });
      await waitFor(() => expect(trigger).toHaveFocus());

      await user.keyboard('[Enter]');
      const item = await screen.findByRole('menuitem', { name: 'Item' });
      await waitFor(() => expect(item).toHaveFocus());

      await user.keyboard('[ArrowRight]');
      await tick();

      expect(item).toHaveFocus();
      expect(screen.getByRole('button', { name: 'Last' })).not.toHaveFocus();
    });
  });

  describe('#5896: keep trigger that reopens popup during exit animation', () => {
    it('keeps trigger 2 active when it reopens during exit animation before controlled commit', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      let finishExit!: () => void;
      const exitFinished = new Promise<void>((resolve) => {
        finishExit = resolve;
      });
      let setExternalOpen!: (open: boolean) => void;
      let defer = false;
      let deferredOpen: boolean | null = null;

      const user = userEvent.setup();
      render(MenuV110Host, {
        props: {
          scenario: 'reopen-exit-trigger',
          deferOpenChange: () => defer,
          onDeferredOpen: (next: boolean) => {
            deferredOpen = next;
          },
          onSetExternalOpen: (fn: (open: boolean) => void) => {
            setExternalOpen = fn;
          },
        },
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
      const popup = screen.getByTestId('popup');

      await user.click(trigger1);
      await waitFor(() => expect(trigger1).toHaveAttribute('aria-expanded', 'true'));

      Object.defineProperty(popup, 'getAnimations', {
        value: () => [{ finished: exitFinished }],
        configurable: true,
      });

      setExternalOpen(false);
      await tick();
      expect(popup).toHaveAttribute('data-ending-style');

      defer = true;
      await user.click(trigger2);
      await waitFor(() => expect(deferredOpen).toBe(true));

      finishExit();
      await Promise.resolve();
      await tick();

      setExternalOpen(true);
      await tick();

      expect(trigger2).toHaveAttribute('aria-expanded', 'true');
      expect(trigger1).toHaveAttribute('aria-expanded', 'false');
    });

    it('clears active trigger when controlled close completes without reopen', async () => {
      let setExternalOpen!: (open: boolean) => void;
      const user = userEvent.setup();
      render(MenuV110Host, {
        props: {
          scenario: 'reopen-exit-trigger',
          onSetExternalOpen: (fn: (open: boolean) => void) => {
            setExternalOpen = fn;
          },
        },
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      await user.click(trigger1);
      await waitFor(() => expect(trigger1).toHaveAttribute('aria-expanded', 'true'));

      setExternalOpen(false);
      await waitFor(() => expect(screen.getByTestId('popup')).toHaveAttribute('data-closed'));

      setExternalOpen(true);
      await waitFor(() => expect(screen.getByTestId('popup')).toHaveAttribute('data-open'));

      expect(trigger1).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('#6111: unified popup open-change rules', () => {
    it('cancels a pending hover open when close() action is called', async () => {
      vi.useFakeTimers();
      const onOpenChange = vi.fn();
      let rootApi: { close: () => void; unmount: () => void } | undefined;

      render(MenuV110Host, {
        props: {
          scenario: 'hover-close-action',
          onOpenChange,
          onRootApi: (api: { close: () => void; unmount: () => void } | undefined) => {
            rootApi = api;
          },
        },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
      fireEvent.mouseEnter(trigger);
      rootApi!.close();
      vi.advanceTimersByTime(200);
      await tick();

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('menu')).toBe(null);
    });

    it('keeps a pending hover open on a closed keepMounted submenu when a sibling opens', async () => {
      const onOpenChange = vi.fn();
      let openFirst!: () => void;

      render(MenuV110Host, {
        props: {
          scenario: 'hover-sibling-submenu',
          onOpenChange,
          onFirstSubmenuOpen: (fn: () => void) => {
            openFirst = fn;
          },
        },
      });

      expect(screen.getByTestId('second-popup')).not.toHaveAttribute('data-open');

      vi.useFakeTimers();
      const secondTrigger = screen.getByRole('menuitem', { name: 'Second' });
      fireEvent.mouseMove(secondTrigger);
      fireEvent.pointerEnter(secondTrigger, { pointerType: 'mouse' });
      fireEvent.mouseEnter(secondTrigger);

      openFirst();
      await tick();
      expect(screen.getByTestId('first-popup')).not.toBe(null);
      expect(onOpenChange).not.toHaveBeenCalled();

      vi.advanceTimersByTime(200);
      await tick();

      expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
      expect(screen.getByTestId('second-popup')).toHaveAttribute('data-open');
    });

    it('reports a close after parent declined hover open without canceling, and not after cancel()', async () => {
      const declinedSpy = vi.fn();
      const r1 = render(MenuV110Host, {
        props: {
          scenario: 'hover-declined-vs-canceled',
          cancelHover: false,
          onOpenChange: (nextOpen: boolean, details: { reason: string }) =>
            declinedSpy(nextOpen, details.reason),
        },
      });
      const trigger1 = screen.getByRole('button', { name: 'Toggle' });
      await fireEvent.pointerEnter(trigger1, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(trigger1);
      await waitFor(() => expect(declinedSpy).toHaveBeenCalledWith(true, REASONS.triggerHover));

      await fireEvent.mouseLeave(trigger1, { relatedTarget: document.body });
      await waitFor(() =>
        expect(declinedSpy).toHaveBeenLastCalledWith(false, REASONS.triggerHover),
      );
      r1.unmount();

      const canceledSpy = vi.fn();
      render(MenuV110Host, {
        props: {
          scenario: 'hover-declined-vs-canceled',
          cancelHover: true,
          onOpenChange: (nextOpen: boolean, details: { reason: string }) =>
            canceledSpy(nextOpen, details.reason),
        },
      });
      const trigger2 = screen.getByRole('button', { name: 'Toggle' });
      await fireEvent.pointerEnter(trigger2, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(trigger2);
      await waitFor(() => expect(canceledSpy).toHaveBeenCalledWith(true, REASONS.triggerHover));

      await fireEvent.mouseLeave(trigger2, { relatedTarget: document.body });
      await tick();
      expect(canceledSpy.mock.calls).toEqual([[true, REASONS.triggerHover]]);
    });

    it('keeps a controlled menubar menu open on a delayed touch click during cooldown', async () => {
      const onOpenChange = vi.fn();
      const user = userEvent.setup();
      render(MenuV110Host, {
        props: { scenario: 'menubar-controlled-touch', onOpenChange },
      });

      await user.click(screen.getByTestId('file-trigger'));
      await screen.findByTestId('file-menu');

      const editTrigger = screen.getByTestId('edit-trigger');
      vi.useFakeTimers();
      try {
        editTrigger.focus();
        await tick();
        expect(onOpenChange).toHaveBeenLastCalledWith(
          true,
          expect.objectContaining({ reason: REASONS.triggerFocus }),
        );

        const touchClick = new MouseEvent('click', { bubbles: true, cancelable: true });
        Object.defineProperty(touchClick, 'pointerType', { value: 'touch' });
        editTrigger.dispatchEvent(touchClick);
        await tick();

        // Touch click during cooldown is ignored BEFORE calling onOpenChange
        expect(onOpenChange).toHaveBeenLastCalledWith(
          true,
          expect.objectContaining({ reason: REASONS.triggerFocus }),
        );
        expect(editTrigger).toHaveAttribute('data-popup-open');

        vi.advanceTimersByTime(310);
        await tick();
      } finally {
        vi.useRealTimers();
      }

      const touchClickAfter = new MouseEvent('click', { bubbles: true, cancelable: true });
      Object.defineProperty(touchClickAfter, 'pointerType', { value: 'touch' });
      editTrigger.dispatchEvent(touchClickAfter);
      await tick();

      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: REASONS.triggerPress }),
      );
      await waitFor(() => expect(screen.queryByTestId('edit-menu')).toBe(null));
    });
  });

  describe('#6064: keep popup open when press is released inside a shadow root', () => {
    it.each([
      { name: 'stays open when the mouseup lands inside the popup', insidePopup: true },
      { name: 'closes when the mouseup lands outside the popup', insidePopup: false },
    ])('a hover-opened menu in a shadow root $name', async ({ insidePopup }) => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadowRoot = host.attachShadow({ mode: 'open' });
      const user = userEvent.setup();

      try {
        render(MenuV110Host, {
          props: { scenario: 'shadow-trigger', shadowContainer: shadowRoot },
        });

        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.hover(trigger);
        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'true');
        });

        const popup = shadowRoot.querySelector('[role="menu"]');
        expect(popup).not.toBe(null);

        (insidePopup ? popup! : document.body).dispatchEvent(
          new MouseEvent('mouseup', {
            bubbles: true,
            composed: true,
            clientX: 500,
            clientY: 500,
          }),
        );
        await tick();

        expect(trigger).toHaveAttribute('aria-expanded', String(insidePopup));
      } finally {
        host.remove();
      }
    });
  });

  describe('#6358: Menu.GroupLabel registers rendered id', () => {
    it('labels the group with the custom id of the render snippet', () => {
      render(MenuV110Host, { props: { scenario: 'group-label-render', omitLabelId: false } });
      expect(screen.getByText('Label')).toHaveAttribute('id', 'custom');
      expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'custom');
    });

    it('does not reference a missing id when the render snippet removes it', () => {
      render(MenuV110Host, { props: { scenario: 'group-label-render', omitLabelId: true } });
      expect(screen.getByText('Label')).not.toHaveAttribute('id');
      expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
    });
  });
});
