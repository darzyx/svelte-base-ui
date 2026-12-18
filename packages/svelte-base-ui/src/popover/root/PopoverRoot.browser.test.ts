import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { resetAnimationFrameScheduler } from '../../utils/animationFrame.svelte.js';
import PopoverRootScenarios from './__fixtures__/PopoverRootScenarios.svelte';
import PopoverRootV110Scenarios from './__fixtures__/PopoverRootV110Scenarios.svelte';

type PopoverVariantMode = 'contained' | 'detached' | 'multiple-detached';

function isScrollLocked(doc: Document): boolean {
  const html = doc.documentElement;
  const body = doc.body;
  return (
    html.style.overflow === 'hidden' ||
    body.style.overflow === 'hidden' ||
    html.hasAttribute('data-base-ui-scroll-locked') ||
    body.hasAttribute('data-base-ui-scroll-locked') ||
    body.style.position === 'fixed'
  );
}

function injectStyle(css: string): HTMLStyleElement {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return styleEl;
}

describe('<Popover.Root /> (browser)', () => {
  let styleEl: HTMLStyleElement | null = null;

  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    styleEl?.remove();
    styleEl = null;
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  describe.for([
    { name: 'contained triggers', mode: 'contained' as PopoverVariantMode },
    { name: 'detached triggers', mode: 'detached' as PopoverVariantMode },
    { name: 'multiple detached triggers', mode: 'multiple-detached' as PopoverVariantMode },
  ])('when using $name', ({ mode }) => {
    describe('hover close transitions', () => {
      it('reopens immediately when re-hovering the trigger during a hover close transition', async () => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        const closeTransitionMs = 10_000;
        styleEl = injectStyle(`
          @keyframes popover-reopen-during-close {
            from { opacity: 1; }
            to { opacity: 0.01; }
          }
          .animation-test-indicator[data-ending-style] {
            animation: popover-reopen-during-close ${closeTransitionMs}ms linear forwards;
          }
        `);

        const screen = await render(PopoverRootScenarios, {
          scenario: 'hover-close-transition',
          mode,
        });
        const trigger = screen.getByRole('button', { name: 'Toggle' });
        const triggerEl = trigger.element() as HTMLElement;

        await trigger.hover();
        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).toHaveAttribute('data-open');
        });

        await userEvent.unhover(trigger);
        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).toHaveAttribute(
            'data-ending-style',
          );
        });

        // Re-enter without a follow-up mousemove so this only passes if the
        // close-transition fast path runs from onMouseEnter.
        triggerEl.dispatchEvent(
          new PointerEvent('pointerenter', { bubbles: false, pointerType: 'mouse' }),
        );
        triggerEl.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));

        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).toHaveAttribute('data-open');
        });
        expect(screen.getByTestId('popover-popup').element()).not.toHaveAttribute('data-closed');
      });
    });

    describe('focus management', () => {
      it('moves focus to the trigger when tabbing backward from the open popup then to the popup when tabbing forward (popup following immediately)', async () => {
        const screen = await render(PopoverRootScenarios, {
          scenario: 'focus-shift-tab-immediate',
          mode,
        });

        const inputInside = screen.getByTestId('input-inside').element() as HTMLElement;
        await vi.waitFor(() => {
          expect(inputInside).toHaveFocus();
        });

        await userEvent.tab({ shift: true });

        await vi.waitFor(() => {
          expect(screen.getByRole('button', { name: 'Toggle' }).element()).toHaveFocus();
        });
        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).toBeVisible();
        });

        await userEvent.tab();
        await vi.waitFor(() => {
          expect(screen.getByTestId('input-inside').element()).toHaveFocus();
        });
      });

      it('moves focus to the trigger when tabbing backward from the open popup then to the popup when tabbing forward (focusable elements between)', async () => {
        const screen = await render(PopoverRootScenarios, {
          scenario: 'focus-between-shift-tab-popup',
          mode,
        });

        await vi.waitFor(() => {
          expect(screen.getByTestId('input-inside').element()).toHaveFocus();
        });

        await userEvent.tab({ shift: true });

        await vi.waitFor(() => {
          expect(screen.getByRole('button', { name: 'Toggle' }).element()).toHaveFocus();
        });
        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).toBeVisible();
        });

        await userEvent.tab();
        await vi.waitFor(() => {
          expect(screen.getByTestId('input-inside').element()).toHaveFocus();
        });
      });

      it('moves focus to the element preceding the trigger when tabbing backward from the trigger while open', async () => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        const screen = await render(PopoverRootScenarios, {
          scenario: 'focus-between-shift-tab-twice',
          mode,
        });

        await vi.waitFor(() => {
          expect(screen.getByTestId('input-inside').element()).toHaveFocus();
        });

        await userEvent.tab({ shift: true });
        await vi.waitFor(() => {
          expect(screen.getByRole('button', { name: 'Toggle' }).element()).toHaveFocus();
        });

        await userEvent.tab({ shift: true });

        await vi.waitFor(() => {
          expect(screen.getByTestId('focus-target').element()).toHaveFocus();
        });
        await vi.waitFor(() => {
          expect(document.querySelector('[data-testid="popover-popup"]')).toBeNull();
        });
      });

      it('moves focus to the trigger when tabbing backward from the open popup then to the popup when tabbing forward (popup preceding)', async () => {
        const screen = await render(PopoverRootScenarios, {
          scenario: 'focus-preceding-shift-tab',
          mode,
        });

        const inputInside = screen.getByTestId('input-inside').element() as HTMLElement;
        await vi.waitFor(() => {
          expect(inputInside).toHaveFocus();
        });

        await userEvent.tab({ shift: true });

        await vi.waitFor(() => {
          expect(screen.getByRole('button', { name: 'Toggle' }).element()).toHaveFocus();
        });
        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).toBeVisible();
        });

        await userEvent.tab();
        await vi.waitFor(() => {
          expect(screen.getByTestId('input-inside').element()).toHaveFocus();
        });
      });
    });

    describe('non-modal focus transitions', () => {
      it('moves focus to the next element when tabbing out of a nested menu inside the popover', async () => {
        const screen = await render(PopoverRootScenarios, {
          scenario: 'non-modal-nested-menu-tab',
          mode,
        });

        await screen.getByRole('button', { name: 'Menu' }).click();

        await vi.waitFor(() => {
          const menu = document.querySelector('[role="menu"]') as HTMLElement | null;
          expect(menu).not.toBeNull();
          expect(menu).toHaveFocus();
        });

        await userEvent.tab();

        await vi.waitFor(() => {
          expect(screen.getByTestId('after').element()).toHaveFocus();
          expect(document.querySelector('[role="menu"]')).toBeNull();
          expect(screen.getByTestId('popover-popup').element()).toBeVisible();
        });
      });

      describe('during the exit animation', () => {
        it('moves focus to the element following the trigger when tabbing forward from the trigger', async () => {
          (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
          styleEl = injectStyle(`
            .popup { transition: opacity 500ms; }
            .popup[data-ending-style] { opacity: 0; }
          `);

          const screen = await render(PopoverRootScenarios, {
            scenario: 'non-modal-exit-animation-tab',
            mode,
          });

          const trigger = screen.getByTestId('trigger');
          await trigger.click();
          await vi.waitFor(() => {
            expect(document.querySelector('[data-testid="popover-popup"]')).not.toBeNull();
          });

          await trigger.click();

          await vi.waitFor(() => {
            expect(screen.getByTestId('popover-popup').element()).toHaveAttribute(
              'data-ending-style',
            );
            expect(trigger.element()).toHaveFocus();
          });

          await userEvent.tab();

          await vi.waitFor(() => {
            expect(screen.getByTestId('focus-target').element()).toHaveFocus();
          });
          await vi.waitFor(() => {
            expect(document.querySelector('[data-testid="popover-popup"]')).toBeNull();
          });
          expect(screen.getByTestId('focus-target').element()).toHaveFocus();
        });
      });

      if (mode !== 'multiple-detached') {
        describe('with no other tabbable element on the page', () => {
          function trackFocusedGuards() {
            const focusedGuards: Element[] = [];
            function handleFocusIn(event: FocusEvent) {
              const target = event.target as Element;
              if (target.hasAttribute('data-base-ui-focus-guard')) {
                focusedGuards.push(target);
              }
            }
            document.addEventListener('focusin', handleFocusIn);
            return {
              focusedGuards,
              stop: () => document.removeEventListener('focusin', handleFocusIn),
            };
          }

          it('does not loop focus between guards when tabbing out of the popup', async () => {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
            const screen = await render(PopoverRootScenarios, {
              scenario: 'non-modal-no-other-tabbable',
              mode,
            });

            await screen.getByTestId('trigger').click();
            await vi.waitFor(() => {
              const popup = document.querySelector('[role="dialog"]') as HTMLElement | null;
              expect(popup).not.toBeNull();
              expect(popup).toHaveFocus();
            });

            const { focusedGuards, stop } = trackFocusedGuards();
            try {
              await userEvent.tab();
            } finally {
              stop();
            }

            await vi.waitFor(() => {
              expect(document.querySelector('[role="dialog"]')).toBeNull();
            });
            expect(new Set(focusedGuards).size).toBe(focusedGuards.length);
            expect(screen.getByTestId('trigger').element()).toHaveFocus();
          });

          it('does not loop focus between guards when shift-tabbing out of the trigger', async () => {
            (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
            const screen = await render(PopoverRootScenarios, {
              scenario: 'non-modal-no-other-tabbable',
              mode,
            });

            const trigger = screen.getByTestId('trigger');
            await trigger.click();
            await vi.waitFor(() => {
              const popup = document.querySelector('[role="dialog"]') as HTMLElement | null;
              expect(popup).not.toBeNull();
              expect(popup).toHaveFocus();
            });
            (trigger.element() as HTMLElement).focus();

            const { focusedGuards, stop } = trackFocusedGuards();
            try {
              await userEvent.tab({ shift: true });
            } finally {
              stop();
            }

            await vi.waitFor(() => {
              expect(document.querySelector('[role="dialog"]')).toBeNull();
            });
            expect(new Set(focusedGuards).size).toBe(focusedGuards.length);
            expect(trigger.element()).toHaveFocus();
          });
        });
      }
    });

    describe('pointerdown removal', () => {
      it('moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses', async () => {
        const screen = await render(PopoverRootScenarios, {
          scenario: 'pointerdown-removal',
          mode,
        });

        const removeButton = screen.getByTestId('remove').element() as HTMLElement;
        await vi.waitFor(() => {
          expect(removeButton).toHaveFocus();
        });
        removeButton.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));

        const popup = screen.getByTestId('popover-popup').element() as HTMLElement;
        await vi.waitFor(() => {
          expect(popup).toHaveFocus();
        });

        await userEvent.click(document.body);

        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).toBeNull();
        });
      });
    });

    describe('scroll locking', () => {
      describe('touch scroll lock', () => {
        it('applies scroll lock when a touch-opened popup covers the viewport width', async () => {
          const screen = await render(PopoverRootScenarios, {
            scenario: 'scroll-lock-wide',
            mode,
          });

          const trigger = screen.getByRole('button', { name: 'Open' }).element() as HTMLElement;
          trigger.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
          );
          trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
          trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));

          await vi.waitFor(() => {
            const popup = document.querySelector('[role="dialog"]') as HTMLElement | null;
            expect(popup).not.toBeNull();
            expect(isScrollLocked(popup!.ownerDocument)).toBe(true);
          });
        });

        it('does not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
          const screen = await render(PopoverRootScenarios, {
            scenario: 'scroll-lock-narrow',
            mode,
          });

          const trigger = screen.getByRole('button', { name: 'Open' }).element() as HTMLElement;
          trigger.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
          );
          trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
          trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));

          let doc!: Document;
          await vi.waitFor(() => {
            const popup = document.querySelector('[role="dialog"]') as HTMLElement | null;
            expect(popup).not.toBeNull();
            doc = popup!.ownerDocument;
          });

          await new Promise<void>((resolve) => {
            requestAnimationFrame(() => resolve());
          });

          expect(isScrollLocked(doc)).toBe(false);
        });
      });
    });

    describe('nested popup interactions', () => {
      it('should not close popover when scrolling nested popup on touch', async () => {
        const screen = await render(PopoverRootScenarios, {
          scenario: 'nested-combobox-touch-scroll',
          mode,
        });

        await vi.waitFor(() => {
          expect(screen.getByTestId('popover-popup').element()).not.toBeNull();
          expect(screen.getByTestId('combobox-popup').element()).not.toBeNull();
        });

        const comboboxPopup = screen.getByTestId('combobox-popup').element() as HTMLElement;

        const dispatchFallbackTouch = () => {
          const touchStart = new Event('touchstart', { bubbles: true });
          Object.defineProperty(touchStart, 'touches', { value: [{ clientX: 100, clientY: 100 }] });
          comboboxPopup.dispatchEvent(touchStart);
          const touchMove = new Event('touchmove', { bubbles: true });
          Object.defineProperty(touchMove, 'touches', { value: [{ clientX: 100, clientY: 50 }] });
          comboboxPopup.dispatchEvent(touchMove);
          const touchEnd = new Event('touchend', { bubbles: true });
          Object.defineProperty(touchEnd, 'changedTouches', {
            value: [{ clientX: 100, clientY: 50 }],
          });
          comboboxPopup.dispatchEvent(touchEnd);
        };

        // Touch constructor is supported in Chromium/WebKit; fallback safely for Firefox where TouchEvent may not be constructed via `new Touch`
        if (typeof Touch !== 'undefined' && typeof TouchEvent !== 'undefined') {
          try {
            const touch1 = new Touch({
              identifier: 1,
              target: comboboxPopup,
              clientX: 100,
              clientY: 100,
            });
            comboboxPopup.dispatchEvent(
              new TouchEvent('touchstart', { bubbles: true, touches: [touch1] }),
            );
            await new Promise((resolve) => setTimeout(resolve, 0));
            const touch2 = new Touch({
              identifier: 1,
              target: comboboxPopup,
              clientX: 100,
              clientY: 50,
            });
            comboboxPopup.dispatchEvent(
              new TouchEvent('touchmove', { bubbles: true, touches: [touch2] }),
            );
            comboboxPopup.dispatchEvent(
              new TouchEvent('touchend', { bubbles: true, changedTouches: [touch2] }),
            );
          } catch {
            dispatchFallbackTouch();
          }
        } else {
          dispatchFallbackTouch();
        }

        expect(document.querySelector('[data-testid="popover-popup"]')).not.toBeNull();
        expect(document.querySelector('[data-testid="combobox-popup"]')).not.toBeNull();
      });
    });
  });

  describe('deferred focus restore (#6015)', () => {
    function holdAnimationFrames() {
      resetAnimationFrameScheduler();
      const frames: FrameRequestCallback[] = [];
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
        frames.push(callback);
        return frames.length;
      });
      return () => {
        frames.splice(0).forEach((callback) => callback(performance.now()));
      };
    }

    afterEach(() => {
      vi.restoreAllMocks();
      resetAnimationFrameScheduler();
    });

    it('keeps focus that moved elsewhere before the deferred re-focus', async () => {
      const screen = await render(PopoverRootV110Scenarios, {
        scenario: 'deferred-restore-focus',
      });

      await userEvent.click(screen.getByTestId('reference'));
      const two = screen.getByRole('button', { name: 'two' }).element() as HTMLElement;
      const three = screen.getByRole('button', { name: 'three' }).element() as HTMLElement;

      await vi.waitFor(() => {
        expect(two).toHaveFocus();
      });

      const runAnimationFrames = holdAnimationFrames();
      (screen.getByRole('button', { name: 'remove' }).element() as HTMLElement).click();
      await tick();
      await Promise.resolve();
      expect(screen.getByTestId('floating').element()).toHaveFocus();

      three.focus();
      runAnimationFrames();

      expect(three).toHaveFocus();
    });

    it('re-focuses the popup when focus is still lost on the next frame', async () => {
      const screen = await render(PopoverRootV110Scenarios, {
        scenario: 'deferred-restore-focus',
      });

      await userEvent.click(screen.getByTestId('reference'));
      await vi.waitFor(() => {
        expect(screen.getByRole('button', { name: 'two' }).element()).toHaveFocus();
      });

      const runAnimationFrames = holdAnimationFrames();
      (screen.getByRole('button', { name: 'remove' }).element() as HTMLElement).click();
      await tick();
      await Promise.resolve();
      const floating = screen.getByTestId('floating').element() as HTMLElement;
      expect(floating).toHaveFocus();

      floating.blur();
      expect(document.body).toHaveFocus();
      runAnimationFrames();

      expect(floating).toHaveFocus();
    });
  });

  describe('tabbing out during exit animation (#6337)', () => {
    it('moves focus after the trigger when tabbing forward from the popup during its exit animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        .exit-anim-popup[data-ending-style] { animation: popover-fade-out 200ms forwards; }
        @keyframes popover-fade-out { to { opacity: 0; } }
      `);

      const screen = await render(PopoverRootV110Scenarios, {
        scenario: 'exit-animation-tab-out',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Toggle' }));
      const inside = screen.getByTestId('inside').element() as HTMLElement;
      await vi.waitFor(() => {
        expect(inside).toBeVisible();
      });
      inside.focus();
      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() => {
        expect(screen.getByTestId('popup').element()).toHaveAttribute('data-ending-style');
      });
      expect(inside).toHaveFocus();

      await userEvent.tab();

      const after = screen.getByTestId('after').element() as HTMLElement;
      expect(after).toHaveFocus();
      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="popup"]')).toBeNull();
      });
      expect(after).toHaveFocus();
    });
  });
});
