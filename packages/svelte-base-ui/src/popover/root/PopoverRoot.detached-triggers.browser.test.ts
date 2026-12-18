import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import rtlUserEvent from '@testing-library/user-event';
import { Popover } from '../index.js';
import PopoverDetachedTriggersHost from './__fixtures__/PopoverDetachedTriggersHost.svelte';

function injectStyle(css: string): HTMLStyleElement {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return styleEl;
}

describe('<Popover.Root /> (detached triggers, browser)', () => {
  let styleEl: HTMLStyleElement | null = null;

  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    styleEl?.remove();
    styleEl = null;
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  describe('multiple triggers within Root', () => {
    it('returns focus to the active trigger when opening programmatically from body focus', async () => {
      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'programmatic-body-focus',
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

      await trigger1.click();
      await screen.getByRole('button', { name: 'Close' }).click();
      await vi.waitFor(() => {
        expect(trigger1.element()).toHaveFocus();
      });

      (trigger1.element() as HTMLElement).blur();
      expect(document.body).toHaveFocus();

      await screen.getByRole('button', { name: 'Open Trigger 2 without focus' }).click();
      await vi.waitFor(() => {
        expect(screen.getByTestId('content').element()).toBeVisible();
      });

      await screen.getByRole('button', { name: 'Close' }).click();
      await vi.waitFor(() => {
        expect(trigger2.element()).toHaveFocus();
      });
    });

    it('returns focus to the previous element when the trigger unmounts while open', async () => {
      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'trigger-unmounts-while-open',
      });

      const fallback = screen.getByRole('button', { name: 'Focus fallback' });
      (fallback.element() as HTMLElement).focus();
      expect(fallback.element()).toHaveFocus();

      await screen.getByRole('button', { name: 'Disappearing trigger' }).click();
      await vi.waitFor(() => {
        expect(screen.getByTestId('content').element()).toBeVisible();
      });

      await screen.getByRole('button', { name: 'Close' }).click();
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="content"]')).toBeNull();
      });
      await vi.waitFor(() => {
        expect(fallback.element()).toHaveFocus();
      });
    });
  });

  describe('multiple detached triggers', () => {
    async function renderHoverDetachedTriggers({
      showClose = false,
      settleTriggerChange = true,
      switchDuration = 120,
      exitDuration = 250,
    }: {
      showClose?: boolean;
      settleTriggerChange?: boolean;
      switchDuration?: number;
      exitDuration?: number;
    } = {}) {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        .positioner {
          transition:
            top ${switchDuration}ms linear,
            left ${switchDuration}ms linear,
            transform ${switchDuration}ms linear;
        }
        .popup {
          opacity: 1;
          transition: opacity ${exitDuration}ms linear;
        }
        .popup[data-ending-style] {
          opacity: 0;
        }
        .positioner[data-instant],
        .popup[data-instant] {
          transition: none;
        }
      `);

      const instantsWhileEnding: (string | undefined)[] = [];
      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'hover-detached-triggers',
        showClose,
        switchDuration,
        exitDuration,
        onEndingInstant: (instant: string | undefined) => instantsWhileEnding.push(instant),
      });

      const user = rtlUserEvent.setup();
      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' }).element() as HTMLElement;

      await user.hover(trigger1);
      await vi.waitFor(() => {
        expect(screen.getByTestId('content').element().textContent).toBe('1');
      });

      await user.hover(trigger2);
      await vi.waitFor(() => {
        expect(screen.getByTestId('content').element().textContent).toBe('2');
      });

      if (settleTriggerChange) {
        await vi.waitFor(() => {
          expect(screen.getByTestId('popup').element()).toHaveAttribute(
            'data-instant',
            'trigger-change',
          );
        });
      }

      instantsWhileEnding.length = 0;

      return {
        screen,
        user,
        trigger1,
        trigger2,
        instantsWhileEnding,
        popup: screen.getByTestId('popup').element() as HTMLElement,
      };
    }

    it('does not apply the trigger-change instant to a hover close after switching triggers', async () => {
      const { user, trigger2, popup, instantsWhileEnding } = await renderHoverDetachedTriggers();

      await user.unhover(trigger2);
      await vi.waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });

      expect(instantsWhileEnding).not.toContain('trigger-change');
    });

    it('does not apply the trigger-change instant to a non-hover close after switching triggers', async () => {
      const { screen, popup, instantsWhileEnding } = await renderHoverDetachedTriggers({
        showClose: true,
      });

      (screen.getByRole('button', { name: 'Close' }).element() as HTMLElement).click();
      await vi.waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });

      expect(instantsWhileEnding).not.toContain('trigger-change');
    });

    it('does not apply the trigger-change instant after switching back to the original trigger', async () => {
      const { screen, user, trigger1, instantsWhileEnding } = await renderHoverDetachedTriggers();

      await user.hover(trigger1);
      await vi.waitFor(() => {
        expect(screen.getByTestId('content').element().textContent).toBe('1');
      });
      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).toHaveAttribute(
          'data-instant',
          'trigger-change',
        );
      });
      instantsWhileEnding.length = 0;

      await user.unhover(trigger1);
      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).toHaveAttribute('data-ending-style');
      });

      expect(instantsWhileEnding).not.toContain('trigger-change');
    });

    it('does not restore the trigger-change instant after a reopen on the same trigger', async () => {
      const { screen, user, trigger2 } = await renderHoverDetachedTriggers({
        settleTriggerChange: false,
        switchDuration: 500,
        exitDuration: 400,
      });

      await user.unhover(trigger2);
      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).toHaveAttribute('data-ending-style');
      });

      await user.hover(trigger2);
      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).not.toHaveAttribute('data-ending-style');
      });

      const reopenedPopup = screen.getByTestId('popup').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      await Promise.all(positioner.getAnimations().map((a) => a.finished.catch(() => {})));

      expect(reopenedPopup).not.toHaveAttribute('data-instant');
    });

    it('does not apply the trigger-change instant to a prop-driven close after a switch', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        .positioner {
          transition: top 300ms linear, left 300ms linear, transform 300ms linear;
        }
        .popup {
          opacity: 1;
          transition: opacity 400ms linear;
        }
        .popup[data-ending-style] {
          opacity: 0;
        }
        .positioner[data-instant],
        .popup[data-instant] {
          transition: none;
        }
      `);

      const endingInstants: (string | undefined)[] = [];
      let controls: {
        setOpen: (v: boolean) => void;
        setTriggerId?: (v: string | null) => void;
      } | null = null;

      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'prop-driven-close-after-switch',
        onEndingInstant: (instant: string | undefined) => endingInstants.push(instant),
        onControls: (c: {
          setOpen: (v: boolean) => void;
          setTriggerId?: (v: string | null) => void;
        }) => {
          controls = c;
        },
      });

      await screen.getByRole('button', { name: 'Trigger 1' }).click();
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
      });

      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).not.toHaveAttribute('data-starting-style');
      });

      controls!.setTriggerId!('t2');
      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).toHaveAttribute(
          'data-instant',
          'trigger-change',
        );
      });

      endingInstants.length = 0;
      controls!.setOpen(false);
      await vi.waitFor(
        () => {
          expect(endingInstants.length).toBeGreaterThan(0);
        },
        { timeout: 2000 },
      );

      expect(endingInstants).not.toContain('trigger-change');

      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup"]')).toBeNull();
      });

      controls!.setOpen(true);
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
      });

      expect(screen.getByTestId('popup').element()).not.toHaveAttribute('data-instant');
    });

    it('does not restore the trigger-change instant when a controlled close commits late', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      const switchDuration = 500;
      const commitDelay = 700;
      styleEl = injectStyle(`
        .positioner {
          transition: top ${switchDuration}ms linear, left ${switchDuration}ms linear, transform ${switchDuration}ms linear;
        }
        .popup {
          opacity: 1;
          transition: opacity 250ms linear;
        }
        .popup[data-ending-style] {
          opacity: 0;
        }
        .positioner[data-instant],
        .popup[data-instant] {
          transition: none;
        }
      `);

      const instantsWhileEnding: (string | undefined)[] = [];
      const instantsWhileClosePending: (string | undefined)[] = [];
      const openedTriggerIds: (string | undefined)[] = [];
      const closeRequestedRef = { current: false };

      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'late-controlled-close',
        commitDelay,
        closeRequestedRef,
        onEndingInstant: (i: string | undefined) => instantsWhileEnding.push(i),
        onClosePendingInstant: (i: string | undefined) => instantsWhileClosePending.push(i),
        onOpenedTriggerId: (id: string | undefined) => openedTriggerIds.push(id),
      });

      const user = rtlUserEvent.setup();
      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' }).element() as HTMLElement;
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' }).element() as HTMLElement;

      await user.hover(trigger1);
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
      });
      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).not.toHaveAttribute('data-starting-style');
      });

      await user.hover(trigger2);
      await user.unhover(trigger2);

      await vi.waitFor(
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
      const { screen, user, trigger2, popup } = await renderHoverDetachedTriggers({
        settleTriggerChange: false,
      });

      const positioner = screen.getByTestId('positioner').element() as HTMLElement;
      await vi.waitFor(() => {
        expect(positioner.getAnimations().length).toBeGreaterThan(0);
      });
      const switchAnimations = positioner.getAnimations();

      await user.unhover(trigger2);
      await vi.waitFor(() => {
        expect(popup).toHaveAttribute('data-ending-style');
      });

      await Promise.all(switchAnimations.map((animation) => animation.finished.catch(() => {})));

      expect(screen.getByTestId('popup').element()).toBe(popup);
      expect(popup).toHaveAttribute('data-ending-style');
      expect(popup).not.toHaveAttribute('data-instant');
    });

    it('renders focus guards around the active detached trigger and reports it on close', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'focus-guards-detached',
        onOpenChange,
      });

      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
      const trigger2El = trigger2.element() as HTMLElement;

      await trigger2.click();
      await vi.waitFor(() => {
        expect(screen.getByRole('dialog').element()).toBeVisible();
      });
      expect(trigger2El.previousElementSibling).toHaveAttribute('data-base-ui-focus-guard');
      expect(trigger2El.nextElementSibling).toHaveAttribute('data-base-ui-focus-guard');

      await screen.getByRole('button', { name: 'Close' }).click();
      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBeNull();
      });
      expect(trigger2El.previousElementSibling).not.toHaveAttribute('data-base-ui-focus-guard');
      expect(trigger2El.nextElementSibling).not.toHaveAttribute('data-base-ui-focus-guard');
      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(onOpenChange.mock.calls[1][0]).toBe(false);
      expect(onOpenChange.mock.calls[1][1].trigger).toBe(trigger2El);
    });

    it('keeps positioning correct when conditional triggers unmount and the tree remounts', async () => {
      const handle = Popover.createHandle();
      const screen = await render(PopoverDetachedTriggersHost, {
        scenario: 'conditional-triggers-remount',
        handle,
      });

      const trigger0 = screen.getByRole('button', { name: 'Trigger 0' }).element() as HTMLElement;
      await vi.waitFor(() => {
        expect(
          Math.abs(
            screen.getByTestId('positioner').element().getBoundingClientRect().left -
              trigger0.getBoundingClientRect().left,
          ),
        ).toBeLessThanOrEqual(1);
      });

      await screen.getByRole('button', { name: 'Toggle' }).click();
      await vi.waitFor(() => {
        const trigger0After = screen
          .getByRole('button', { name: 'Trigger 0' })
          .element() as HTMLElement;
        expect(
          Math.abs(
            screen.getByTestId('positioner').element().getBoundingClientRect().left -
              trigger0After.getBoundingClientRect().left,
          ),
        ).toBeLessThanOrEqual(1);
      });
    });
  });
});
