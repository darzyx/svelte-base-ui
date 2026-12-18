import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import rtlUserEvent from '@testing-library/user-event';
import { userEvent } from 'vitest/browser';
import { Timeout } from '../../utils/timeout.svelte.js';
import type { MenuPopupState } from '../types.js';
import MenuDetachedTriggersHost from '../__fixtures__/MenuDetachedTriggersHost.svelte';

async function waitMs(ms: number) {
  const timeout = Timeout.create();
  await new Promise<void>((resolve) => {
    timeout.start(ms, resolve);
  });
}

describe('<Menu.Root /> detached triggers (browser)', () => {
  beforeEach(async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    await userEvent.hover(document.body, { force: true, position: { x: 0, y: 0 } });
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  describe('multiple detached triggers', () => {
    async function renderHoverDetachedTriggers({
      settleTriggerChange = true,
    }: {
      settleTriggerChange?: boolean;
    } = {}) {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
      const instantsWhileEnding: (string | undefined)[] = [];

      render(MenuDetachedTriggersHost, {
        props: {
          scenario: 'hover-detached-triggers',
          onPopupState(state: MenuPopupState) {
            if (state.transitionStatus === 'ending') {
              instantsWhileEnding.push(state.instant);
            }
          },
        },
      });

      const user = rtlUserEvent.setup();
      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

      await user.hover(trigger1);
      await waitFor(() => {
        expect(screen.getByTestId('content').textContent).toBe('1');
      });

      await user.hover(trigger2);
      await waitFor(() => {
        expect(screen.getByTestId('content').textContent).toBe('2');
      });

      if (settleTriggerChange) {
        await waitFor(() => {
          expect(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'trigger-change');
        });
      }

      instantsWhileEnding.length = 0;

      return {
        user,
        trigger1,
        trigger2,
        instantsWhileEnding,
        popup: screen.getByTestId('popup'),
      };
    }

    it('does not apply the trigger-change instant to a hover close after switching triggers', async () => {
      const { user, trigger2, popup, instantsWhileEnding } = await renderHoverDetachedTriggers();

      await user.unhover(trigger2);
      await waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });

      expect(instantsWhileEnding).not.toContain('trigger-change');
    });

    it('does not restore the trigger-change instant when a controlled close commits late', async () => {
      globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

      const instantsWhileEnding: (string | undefined)[] = [];
      const instantsWhileClosePending: (string | undefined)[] = [];
      const openedTriggerIds: (string | undefined)[] = [];
      let closeRequested = false;

      render(MenuDetachedTriggersHost, {
        props: {
          scenario: 'late-controlled-close',
          switchDuration: 300,
          commitDelay: 600,
          onOpenedTriggerId: (id: string | undefined) => openedTriggerIds.push(id),
          onCloseRequested: () => {
            closeRequested = true;
          },
          onPopupState(state: MenuPopupState) {
            if (state.transitionStatus === 'ending') {
              instantsWhileEnding.push(state.instant);
            } else if (closeRequested) {
              instantsWhileClosePending.push(state.instant);
            }
          },
        },
      });

      const user = rtlUserEvent.setup();
      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

      await user.hover(trigger1);
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).not.toBeNull();
      });
      await waitFor(() => {
        expect(screen.getByTestId('popup')).not.toHaveAttribute('data-starting-style');
      });

      await user.hover(trigger2);
      await user.unhover(trigger2);

      await waitFor(
        () => {
          expect(instantsWhileEnding.length).toBeGreaterThan(0);
        },
        { timeout: 2000 },
      );

      expect(openedTriggerIds).toEqual(['trigger-1', 'trigger-2']);
      expect(instantsWhileClosePending).toContain('trigger-change');
      expect(instantsWhileEnding).not.toContain('trigger-change');
    });

    it('does not restore the trigger-change instant after a hover close has started', async () => {
      const { user, trigger2, popup } = await renderHoverDetachedTriggers({
        settleTriggerChange: false,
      });

      const positioner = screen.getByTestId('positioner');
      await waitFor(() => {
        expect(positioner.getAnimations().length).toBeGreaterThan(0);
      });
      const switchAnimations = positioner.getAnimations();

      await user.unhover(trigger2);
      await waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });

      await Promise.all(switchAnimations.map((animation) => animation.finished));

      expect(screen.getByTestId('popup')).toBe(popup);
      expect(popup).toHaveAttribute('data-ending-style');
      expect(popup).not.toHaveAttribute('data-instant');
    });
  });

  describe('nested menus', () => {
    describe.each([{ mode: 'contained' as const }, { mode: 'detached' as const }])(
      'with $mode triggers',
      ({ mode }) => {
        it('supports keyboard navigation regardless of which trigger opened the menu', async () => {
          render(MenuDetachedTriggersHost, {
            props: { scenario: 'two-trigger-nested', mode, openOnHover: true },
          });

          const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
          const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

          await userEvent.click(trigger1);
          await screen.findByTestId('menu');
          await waitFor(() => {
            expect(screen.getByRole('menu')).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowDown}');
          await userEvent.keyboard('{ArrowDown}');

          const submenuTrigger = await screen.findByTestId('submenu-trigger');
          await waitFor(() => {
            expect(submenuTrigger).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowRight}');

          const submenuItem = await screen.findByTestId('submenu-item');
          await waitFor(() => {
            expect(submenuItem).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowLeft}');
          await waitFor(() => {
            expect(screen.queryByTestId('submenu')).toBeNull();
          });
          expect(submenuTrigger).toHaveFocus();

          await userEvent.keyboard('{Escape}');
          await waitFor(() => {
            expect(screen.queryByTestId('menu')).toBeNull();
          });

          await userEvent.click(trigger2);
          await screen.findByTestId('menu');
        });

        it('opens a submenu on click when hover is disabled', async () => {
          render(MenuDetachedTriggersHost, {
            props: { scenario: 'two-trigger-nested', mode, openOnHover: false },
          });

          const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
          const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

          await userEvent.click(trigger1);
          await screen.findByTestId('menu');
          expect(screen.queryByTestId('submenu')).toBeNull();

          const submenuTrigger = screen.getByTestId('submenu-trigger');
          await userEvent.click(submenuTrigger);

          const submenuItem = await screen.findByTestId('submenu-item');
          expect(submenuItem.textContent).toBe('Nested');

          await userEvent.click(submenuItem);
          await waitFor(() => {
            expect(screen.queryByTestId('menu')).toBeNull();
          });

          await userEvent.click(trigger2);
          await screen.findByTestId('menu');
          expect(screen.queryByTestId('submenu')).toBeNull();
        });

        it('closes every level when clicking outside the deepest submenu', async () => {
          render(MenuDetachedTriggersHost, {
            props: { scenario: 'two-trigger-deep-nested', mode },
          });

          const trigger = screen.getByRole('button', { name: 'Trigger 1' });
          await userEvent.click(trigger);
          await screen.findByTestId('level-1');
          await waitFor(() => {
            expect(screen.getByRole('menu')).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowDown}');
          await userEvent.keyboard('{ArrowDown}');

          const submenuTrigger1 = await screen.findByTestId('submenu-trigger-1');
          await waitFor(() => {
            expect(submenuTrigger1).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowRight}');
          await screen.findByTestId('level-2');
          await waitFor(() => {
            expect(screen.getByRole('menuitem', { name: 'Item 2' })).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowDown}');
          const submenuTrigger2 = await screen.findByTestId('submenu-trigger-2');
          await waitFor(() => {
            expect(submenuTrigger2).toHaveFocus();
          });

          await userEvent.keyboard('{ArrowRight}');
          await screen.findByTestId('level-3');

          const outside = screen.getByTestId('outside');
          fireEvent.pointerDown(outside);
          fireEvent.mouseDown(outside);
          fireEvent.click(outside);

          await waitFor(() => {
            expect(screen.queryByTestId('level-1')).toBeNull();
          });
          expect(screen.queryByTestId('level-2')).toBeNull();
          expect(screen.queryByTestId('level-3')).toBeNull();
        });

        it('selects nested items with click, drag, release', async () => {
          const clickSpy = vi.fn();
          render(MenuDetachedTriggersHost, {
            props: {
              scenario: 'two-trigger-nested',
              mode,
              openOnHover: true,
              onSubmenuItemClick: clickSpy,
            },
          });

          const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
          fireEvent.mouseDown(trigger1);

          await screen.findByTestId('menu');

          const submenuTrigger = await screen.findByTestId('submenu-trigger');
          await userEvent.hover(submenuTrigger);
          await screen.findByTestId('submenu');

          await waitMs(200);

          const submenuItem = await screen.findByTestId('submenu-item');
          fireEvent.mouseUp(submenuItem);

          await waitFor(() => {
            expect(screen.queryByTestId('menu')).toBeNull();
          });
          expect(clickSpy).toHaveBeenCalledTimes(1);

          const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
          await userEvent.click(trigger2);
          await screen.findByTestId('menu');
        });
      },
    );
  });
});
