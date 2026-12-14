import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import type { MenuPopupState } from '../types.js';
import MenuPopupTransitionHost from '../__fixtures__/MenuPopupTransitionHost.svelte';

type PopupState = Pick<MenuPopupState, 'open' | 'transitionStatus'>;

describe('Menu popup transition state (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
  });

  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    cleanup();
  });

  it.each([
    { controlled: false, keepMounted: false, defaultOpen: false },
    { controlled: false, keepMounted: false, defaultOpen: true },
    { controlled: false, keepMounted: true, defaultOpen: false },
    { controlled: false, keepMounted: true, defaultOpen: true },
    { controlled: true, keepMounted: false, defaultOpen: false },
    { controlled: true, keepMounted: false, defaultOpen: true },
    { controlled: true, keepMounted: true, defaultOpen: false },
    { controlled: true, keepMounted: true, defaultOpen: true },
  ])(
    'starts each opening once (controlled=$controlled, keepMounted=$keepMounted, defaultOpen=$defaultOpen)',
    async ({ controlled, keepMounted, defaultOpen }) => {
      const states: PopupState[] = [];
      function onState(state: PopupState) {
        const previous = states[states.length - 1];
        if (
          previous?.open !== state.open ||
          previous?.transitionStatus !== state.transitionStatus
        ) {
          states.push(state);
        }
      }
      const completed = vi.fn();

      render(MenuPopupTransitionHost, {
        props: {
          scenario: 'transition-state',
          controlled,
          keepMounted,
          defaultOpen,
          onState,
          onOpenChangeComplete: completed,
        },
      });

      async function expectCompletedAfterAnimations(popup: HTMLElement, open: boolean) {
        await waitFor(() => {
          popup.getAnimations().forEach((animation) => animation.finish());
          expect(completed).toHaveBeenCalledExactlyOnceWith(open);
        });
      }

      async function openMenu() {
        states.length = 0;
        completed.mockClear();
        await userEvent.click(screen.getByRole('button', { name: 'Toggle' }));
        const popup = await screen.findByRole('menu');
        await waitFor(() => expect(popup.getAnimations().length).toBeGreaterThan(0));
        expect(completed).not.toHaveBeenCalled();
        await expectCompletedAfterAnimations(popup, true);
        expect(popup.getAnimations()).toHaveLength(0);
        expect(states.filter((state) => state.open)).toEqual([
          { open: true, transitionStatus: 'starting' },
          { open: true, transitionStatus: undefined },
        ]);
      }

      async function expectInitialOpen() {
        await waitFor(() => expect(completed).toHaveBeenCalledExactlyOnceWith(true));
        expect(states).toEqual([{ open: true, transitionStatus: undefined }]);
      }

      if (defaultOpen) {
        await expectInitialOpen();
      } else {
        await openMenu();
      }

      async function closeAndReopen() {
        completed.mockClear();
        const popup = screen.getByRole('menu');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(popup.getAnimations().length).toBeGreaterThan(0));
        expect(completed).not.toHaveBeenCalled();
        await expectCompletedAfterAnimations(popup, false);
        expect(popup.isConnected).toBe(keepMounted);
        await openMenu();
      }

      await closeAndReopen();
      if (defaultOpen && keepMounted) {
        await closeAndReopen();
      }

      // A reversed exit keeps the lifecycle mounted. It must not start a new entry phase
      // or report completion for the canceled close.
      completed.mockClear();
      const popup = screen.getByRole('menu');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(popup.getAnimations().length).toBeGreaterThan(0));
      expect(completed).not.toHaveBeenCalled();
      states.length = 0;
      await userEvent.click(screen.getByRole('button', { name: 'Toggle' }));
      await waitFor(() => expect(popup).toHaveAttribute('data-open'));
      await expectCompletedAfterAnimations(popup, true);
      expect(screen.getByRole('menu')).toBe(popup);
      expect(states.some((state) => state.transitionStatus === 'starting')).toBe(false);
      expect(popup.getAnimations()).toHaveLength(0);
    },
  );
});
