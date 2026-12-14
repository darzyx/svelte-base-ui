import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import type { PopoverPopupState } from '../types.js';
import PopoverPopupTransitionStateHost from './__fixtures__/PopoverPopupTransitionStateHost.svelte';

type PopupState = Pick<PopoverPopupState, 'open' | 'transitionStatus'>;

describe('Popover popup transition state', () => {
  let styleEl: HTMLStyleElement | null = null;

  afterEach(() => {
    styleEl?.remove();
    styleEl = null;
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  it('starts each opening once when the popup is kept mounted', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    styleEl = document.createElement('style');
    styleEl.textContent = `
      .transition-state-popup { opacity: 0; transition: opacity 10s linear; }
      .transition-state-popup[data-enter] { opacity: 1; }
    `;
    document.head.appendChild(styleEl);

    const states: PopupState[] = [];
    function onState(state: PopupState) {
      const previous = states[states.length - 1];
      if (previous?.open !== state.open || previous?.transitionStatus !== state.transitionStatus) {
        states.push(state);
      }
    }
    const completed = vi.fn();

    const screen = await render(PopoverPopupTransitionStateHost, {
      onState,
      onOpenChangeComplete: completed,
    });
    const trigger = screen.getByRole('button', { name: 'Toggle' });

    async function finishPhase(element: HTMLElement) {
      await vi.waitFor(() => expect(element.getAnimations().length).toBeGreaterThan(0));
      expect(completed).not.toHaveBeenCalled();
      element.getAnimations().forEach((animation) => animation.finish());
    }

    async function openPopover() {
      states.length = 0;
      completed.mockClear();
      await trigger.click();
      let popup!: HTMLElement;
      await vi.waitFor(() => {
        const found = document.querySelector('[role="dialog"]') as HTMLElement | null;
        expect(found).not.toBeNull();
        popup = found!;
      });
      await finishPhase(popup);
      await vi.waitFor(() => expect(completed).toHaveBeenCalledTimes(1));
      expect(completed).toHaveBeenCalledWith(true);
      expect(states.filter((state) => state.open)).toEqual([
        { open: true, transitionStatus: 'starting' },
        { open: true, transitionStatus: undefined },
      ]);
      return popup;
    }

    async function closePopover(popup: HTMLElement) {
      completed.mockClear();
      await userEvent.keyboard('{Escape}');
      await finishPhase(popup);
      await vi.waitFor(() => expect(completed).toHaveBeenCalledTimes(1));
      expect(completed).toHaveBeenCalledWith(false);
      expect(popup.isConnected).toBe(true);
    }

    const popup = await openPopover();
    await closePopover(popup);
    expect(await openPopover()).toBe(popup);
  });
});
