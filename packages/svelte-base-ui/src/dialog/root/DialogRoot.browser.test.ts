import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { platform } from '../../utils/platform/index.js';
import { REASONS } from '../../internals/reasons.js';
import type { DialogRootChangeEventDetails } from '../index.js';
import DialogRootUpstreamHost from './__fixtures__/DialogRootUpstreamHost.svelte';

type TriggerVariant = 'contained' | 'detached' | 'multiple-detached';

function injectStyle(css: string): HTMLStyleElement {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return styleEl;
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

function isPageLocked() {
  const html = document.documentElement;
  const { overflow, overflowX, overflowY } = getComputedStyle(html);
  const htmlScrolls = /auto|scroll|overlay|hidden|clip/.test(overflow + overflowY + overflowX);
  return /hidden|clip/.test(getComputedStyle(htmlScrolls ? html : document.body).overflowY);
}

describe('<Dialog.Root /> (browser)', () => {
  let styleEl: HTMLStyleElement | null = null;

  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    styleEl?.remove();
    styleEl = null;
    document.documentElement.removeAttribute('style');
    document.body.removeAttribute('style');
    document.body.removeAttribute('data-scroll-locked');
  });

  it.skipIf(!platform.engine.blink)(
    'ignores a native click whose pointerdown opened the dialog',
    async () => {
      const { cdp } = await import('vitest/browser');
      const openChangeSpy = vi.fn();
      const documentClicks: MouseEvent[] = [];

      await render(DialogRootUpstreamHost, {
        scenario: 'pointerdown-open',
        onOpenChange: (nextOpen: boolean, details: DialogRootChangeEventDetails) => {
          openChangeSpy(nextOpen, details.reason);
        },
      });

      const openButton = document.querySelector('button') as HTMLButtonElement;
      const frame = window.frameElement as HTMLIFrameElement | null;
      const frameRect = frame?.getBoundingClientRect();
      const buttonRect = openButton.getBoundingClientRect();
      const buttonCenter = {
        x:
          (frameRect?.left ?? 0) +
          (frame?.clientLeft ?? 0) +
          buttonRect.left +
          buttonRect.width / 2,
        y: (frameRect?.top ?? 0) + (frame?.clientTop ?? 0) + buttonRect.top + buttonRect.height / 2,
      };
      const session = cdp() as any;

      function recordClick(event: MouseEvent) {
        documentClicks.push(event);
      }

      document.addEventListener('click', recordClick, true);

      try {
        await session.send('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          ...buttonCenter,
        });
        await session.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          ...buttonCenter,
          button: 'left',
          buttons: 1,
          clickCount: 1,
        });

        await vi.waitFor(() => {
          expect(document.querySelector('[data-testid="popup"]')).not.toBe(null);
        });

        await session.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          ...buttonCenter,
          button: 'left',
          buttons: 0,
          clickCount: 1,
        });

        await vi.waitFor(() => {
          expect(documentClicks.some((event) => event.isTrusted)).toBe(true);
        });

        const trustedClick = documentClicks.find((event) => event.isTrusted);
        expect(trustedClick?.target).not.toBe(openButton);
        const popup = document.querySelector('[data-testid="popup"]') as HTMLElement;
        expect(popup.contains(trustedClick?.target as Node)).toBe(false);
        expect(document.querySelector('[data-testid="popup"]')).not.toBe(null);
        expect(openChangeSpy).not.toHaveBeenCalledWith(false, REASONS.outsidePress);

        await session.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          ...buttonCenter,
          button: 'left',
          buttons: 1,
          clickCount: 1,
        });
        await session.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          ...buttonCenter,
          button: 'left',
          buttons: 0,
          clickCount: 1,
        });

        await vi.waitFor(() => {
          expect(document.querySelector('[data-testid="popup"]')).toBe(null);
        });
        expect(openChangeSpy).toHaveBeenCalledWith(false, REASONS.outsidePress);
      } finally {
        document.removeEventListener('click', recordClick, true);
      }
    },
  );

  describe.for([
    { name: 'contained triggers', variant: 'contained' as TriggerVariant },
    { name: 'detached triggers', variant: 'detached' as TriggerVariant },
    { name: 'multiple detached triggers', variant: 'multiple-detached' as TriggerVariant },
  ])('when using $name', ({ variant }) => {
    describe('clicks on user backdrop', () => {
      it('detects clicks on user backdrop', async () => {
        const handleOpenChange = vi.fn();

        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'user-backdrop-click',
          variant,
          onOpenChange: handleOpenChange,
        });

        await userEvent.click(screen.getByTestId('backdrop'), { position: { x: 10, y: 10 } });

        await vi.waitFor(() => {
          expect(handleOpenChange.mock.calls.length).toBe(1);
        });
        expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
      });

      it('does not change open state on non-main button clicks', async () => {
        const handleOpenChange = vi.fn();

        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'user-backdrop-click',
          variant,
          onOpenChange: handleOpenChange,
        });

        await userEvent.click(screen.getByTestId('backdrop'), {
          button: 'right',
          position: { x: 10, y: 10 },
        });

        expect(handleOpenChange.mock.calls.length).toBe(0);
      });
    });

    it('waits for the exit transition to finish before unmounting', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        .dialog {
          opacity: 0;
          transition: opacity 200ms;
        }
        .dialog[data-open] {
          opacity: 1;
        }
      `);

      const notifyTransitionEnd = vi.fn();

      const { rerender } = await render(DialogRootUpstreamHost, {
        scenario: 'exit-transition',
        variant,
        open: true,
        onTransitionEnd: notifyTransitionEnd,
      });

      // Ensure the browser has computed initial opacity: 1 before transitioning to opacity: 0
      const initialDialog = document.querySelector('[role="dialog"]') as HTMLElement;
      expect(getComputedStyle(initialDialog).opacity).toBe('1');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      await rerender({
        scenario: 'exit-transition',
        variant,
        open: false,
        onTransitionEnd: notifyTransitionEnd,
      });

      const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null;
      expect(dialog).not.toBe(null);
      expect(dialog?.hidden).toBe(false);

      await vi.waitFor(() => {
        const d = document.querySelector('[role="dialog"]') as HTMLElement | null;
        expect(d === null || d.hidden).toBe(true);
      });

      expect(notifyTransitionEnd.mock.calls.length).toBe(1);
    });

    describe('nested popups', () => {
      it('should not dismiss the dialog when dismissing outside a nested modal menu', async () => {
        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'nested-menu',
          variant,
        });

        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).not.toBe(null);
        });

        await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="menu"]')).not.toBe(null);
        });

        const menuPositioner = document.querySelector(
          '[data-testid="menu-positioner"]',
        ) as HTMLElement;
        const menuInternalBackdrop = menuPositioner.previousElementSibling as HTMLElement;
        menuInternalBackdrop.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, button: 0 }),
        );
        menuInternalBackdrop.click();

        await vi.waitFor(() => {
          expect(document.querySelector('[role="menu"]')).toBe(null);
        });
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);

        const dialogPopup = document.querySelector('[data-testid="dialog-popup"]') as HTMLElement;
        const dialogInternalBackdrop = dialogPopup.previousElementSibling
          ?.previousElementSibling as HTMLElement;
        dialogInternalBackdrop.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, button: 0 }),
        );
        dialogInternalBackdrop.click();

        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).toBe(null);
        });
      });

      it('should not dismiss the dialog when dismissing outside a nested select popup', async () => {
        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'nested-select',
          variant,
        });

        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).not.toBe(null);
        });

        await userEvent.click(screen.getByTestId('select-trigger'));
        await vi.waitFor(() => {
          expect(screen.getByRole('listbox').query()).not.toBe(null);
          const pos = document.querySelector('[data-testid="select-positioner"]');
          expect(pos?.previousElementSibling).not.toBe(null);
        });

        const selectPositioner = document.querySelector(
          '[data-testid="select-positioner"]',
        ) as HTMLElement;
        const selectInternalBackdrop = selectPositioner.previousElementSibling as HTMLElement;
        selectInternalBackdrop.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, button: 0 }),
        );
        selectInternalBackdrop.click();

        await vi.waitFor(() => {
          expect(screen.getByRole('listbox').query()).toBe(null);
        });
        expect(document.querySelector('[role="dialog"]')).not.toBe(null);

        const dialogPopup = document.querySelector('[data-testid="dialog-popup"]') as HTMLElement;
        const dialogInternalBackdrop = dialogPopup.previousElementSibling
          ?.previousElementSibling as HTMLElement;
        dialogInternalBackdrop.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, button: 0 }),
        );
        dialogInternalBackdrop.click();

        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).toBe(null);
        });
      });

      it('should not close the parent menu when Escape is pressed in a nested dialog', async () => {
        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'menu-with-nested-dialog',
          variant,
        });

        await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="menu"]')).not.toBe(null);
        });

        await userEvent.click(screen.getByRole('menuitem', { name: 'Open dialog' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).not.toBe(null);
        });

        await userEvent.keyboard('{Escape}');

        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).toBe(null);
        });
        expect(document.querySelector('[role="menu"]')).not.toBe(null);
      });
    });

    describe('pointerdown removal', () => {
      it('moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses', async () => {
        await render(DialogRootUpstreamHost, {
          scenario: 'pointerdown-remove-child',
          variant,
        });

        const removeButton = document.querySelector('[data-testid="remove"]') as HTMLElement;
        await vi.waitFor(() => {
          expect(document.activeElement).toBe(removeButton);
        });

        removeButton.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));

        const popup = document.querySelector('[data-testid="dialog-popup"]') as HTMLElement;
        await vi.waitFor(() => {
          expect(document.activeElement).toBe(popup);
        });

        document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        document.body.click();

        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).toBe(null);
        });
      });

      it('dismisses on first outside click after NumberField scrub interaction (pointer lock path)', async () => {
        const originalRequestPointerLock = Element.prototype.requestPointerLock;
        const requestPointerLockSpy = vi.fn(() => Promise.resolve());
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        try {
          Element.prototype.requestPointerLock =
            requestPointerLockSpy as typeof originalRequestPointerLock;

          await render(DialogRootUpstreamHost, {
            scenario: 'numberfield-scrub',
          });

          const scrubArea = document.querySelector('[data-testid="scrub-area"]') as HTMLElement;

          scrubArea.dispatchEvent(
            new PointerEvent('pointerdown', {
              bubbles: true,
              cancelable: true,
              pointerType: 'mouse',
              button: 0,
            }),
          );
          scrubArea.dispatchEvent(
            new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }),
          );
          document.body.dispatchEvent(
            new PointerEvent('pointerup', {
              bubbles: true,
              cancelable: true,
              pointerType: 'mouse',
              button: 0,
            }),
          );
          document.body.dispatchEvent(
            new MouseEvent('mouseup', { bubbles: true, cancelable: true, button: 0 }),
          );
          // Advance the legitimate 0ms prevented-press suppression timer in createDismiss.
          vi.advanceTimersByTime(0);

          document.body.click();

          await vi.waitFor(() => {
            expect(document.querySelector('[role="dialog"]')).toBe(null);
          });
          expect(requestPointerLockSpy.mock.calls.length).toBe(platform.engine.webkit ? 0 : 1);
        } finally {
          vi.useRealTimers();
          Element.prototype.requestPointerLock = originalRequestPointerLock;
        }
      });
    });

    describe('prop: onOpenChangeComplete', () => {
      it('waits for a restarted enter animation to finish', async () => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        styleEl = injectStyle(`
          @keyframes test-enter-a {
            from { opacity: 0; }
          }
          @keyframes test-enter-b {
            from { opacity: 0; }
          }
          .animation-test-indicator.animation-a[data-open] {
            animation: test-enter-a 200ms linear;
          }
          .animation-test-indicator.animation-b[data-open] {
            animation: test-enter-b 200ms linear;
          }
        `);

        const onOpenChangeComplete = vi.fn();

        await render(DialogRootUpstreamHost, {
          scenario: 'restarted-enter-animation',
          variant,
          onOpenChangeComplete,
        });

        const openBtn = Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent === 'Open externally',
        ) as HTMLButtonElement;
        openBtn.click();

        await vi.waitFor(() => {
          const popup = document.querySelector(
            '[data-testid="dialog-popup"]',
          ) as HTMLElement | null;
          expect(popup).not.toBe(null);
          expect(popup!.getAnimations().length).not.toBe(0);
        });

        const swapBtn = Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent === 'Swap animation',
        ) as HTMLButtonElement;
        swapBtn.click();

        await flushMicrotasks();
        expect(onOpenChangeComplete.mock.calls.length).toBe(0);

        await vi.waitFor(() => {
          expect(onOpenChangeComplete.mock.calls.length).toBe(1);
        });
        expect(onOpenChangeComplete.mock.calls[0][0]).toBe(true);
      });

      it('does not get called on open when dismissed during the enter animation', async () => {
        (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
        styleEl = injectStyle(`
          .animation-test-indicator {
            opacity: 0;
            transition: opacity 200ms linear;
          }
          .animation-test-indicator[data-open] {
            opacity: 1;
          }
          .animation-test-indicator[data-open][data-starting-style] {
            opacity: 0;
          }
          .animation-test-indicator[data-ending-style] {
            opacity: 0;
          }
        `);

        const onOpenChangeComplete = vi.fn();

        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'dismiss-during-enter',
          variant,
          onOpenChangeComplete,
        });

        await userEvent.click(screen.getByText('Open externally'));

        await vi.waitFor(() => {
          expect(document.querySelector('[data-testid="dialog-popup"]')).not.toBe(null);
        });

        const popup = document.querySelector('[data-testid="dialog-popup"]') as HTMLElement;
        await vi.waitFor(() => {
          expect(popup.getAnimations().some((anim) => anim.playState !== 'finished')).toBe(true);
        });

        const internalBackdrop = popup.previousElementSibling
          ?.previousElementSibling as HTMLElement;
        internalBackdrop.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, button: 0 }),
        );
        internalBackdrop.click();

        await vi.waitFor(() => {
          expect(document.querySelector('[data-testid="dialog-popup"]')).toBe(null);
        });

        expect(onOpenChangeComplete.mock.calls.length).toBe(1);
        expect(onOpenChangeComplete.mock.calls[0][0]).toBe(false);
      });
    });
  });

  describe('touch outside press', () => {
    function createTouch(
      target: EventTarget,
      point: { clientX: number; clientY: number },
      identifier = 1,
    ) {
      if (typeof Touch === 'function') {
        try {
          return new Touch({ identifier, target, ...point });
        } catch {
          // Safari/WebKit throws `Illegal constructor` on `new Touch(...)`.
        }
      }
      return { identifier, target, ...point } as unknown as Touch;
    }

    function createTouchEvent(
      type: 'touchstart' | 'touchmove' | 'touchend',
      init: { touches?: Touch[]; changedTouches?: Touch[] },
    ): Event {
      if (typeof TouchEvent === 'function') {
        try {
          return new TouchEvent(type, { bubbles: true, cancelable: true, ...init });
        } catch {
          // Safari/WebKit rejects synthetic Touch objects in `new TouchEvent(...)`.
        }
      }
      const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
      Object.defineProperties(event, {
        touches: { configurable: true, value: init.touches ?? [] },
        changedTouches: { configurable: true, value: init.changedTouches ?? [] },
      });
      return event;
    }

    function tapOutside(element: HTMLElement) {
      const start = { clientX: 50, clientY: 50 };
      const end = { clientX: 50, clientY: 56 };

      element.dispatchEvent(
        createTouchEvent('touchstart', {
          touches: [createTouch(element, start)],
        }),
      );
      element.dispatchEvent(
        createTouchEvent('touchmove', {
          touches: [createTouch(element, end)],
        }),
      );
      element.dispatchEvent(
        createTouchEvent('touchend', {
          changedTouches: [createTouch(element, end)],
          touches: [],
        }),
      );
    }

    async function expectClosesOnTouchTapOutside(modal: false | 'trap-focus') {
      const handleOpenChange = vi.fn();

      await render(DialogRootUpstreamHost, {
        scenario: 'touch-outside',
        modal,
        onOpenChange: handleOpenChange,
      });

      expect(document.querySelector('[role="dialog"]')).not.toBe(null);

      tapOutside(document.querySelector('[data-testid="outside"]') as HTMLElement);

      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBe(null);
      });
      expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
    }

    it('closes a non-modal dialog without a backdrop', async () => {
      await expectClosesOnTouchTapOutside(false);
    });

    it('closes a trap-focus dialog without a backdrop', async () => {
      await expectClosesOnTouchTapOutside('trap-focus');
    });

    it('does not close when another touch is still active on touchend', async () => {
      const handleOpenChange = vi.fn();

      await render(DialogRootUpstreamHost, {
        scenario: 'touch-outside',
        modal: false,
        onOpenChange: handleOpenChange,
      });

      const outside = document.querySelector('[data-testid="outside"]') as HTMLElement;
      const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
      const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 }, 2);
      const touch1End = createTouch(outside, { clientX: 50, clientY: 56 });

      outside.dispatchEvent(
        createTouchEvent('touchstart', { touches: [touch1Start, touch2Start] }),
      );
      outside.dispatchEvent(createTouchEvent('touchmove', { touches: [touch1End, touch2Start] }));
      outside.dispatchEvent(
        createTouchEvent('touchend', {
          changedTouches: [touch1End],
          touches: [touch2Start],
        }),
      );

      await flushMicrotasks();

      expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      expect(handleOpenChange.mock.calls.length).toBe(0);
    });

    it('does not close when two touches are lifted simultaneously on touchend', async () => {
      const handleOpenChange = vi.fn();

      await render(DialogRootUpstreamHost, {
        scenario: 'touch-outside',
        modal: false,
        onOpenChange: handleOpenChange,
      });

      const outside = document.querySelector('[data-testid="outside"]') as HTMLElement;
      const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
      const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 }, 2);
      const touch1End = createTouch(outside, { clientX: 50, clientY: 56 });
      const touch2End = createTouch(outside, { clientX: 70, clientY: 76 }, 2);

      outside.dispatchEvent(
        createTouchEvent('touchstart', { touches: [touch1Start, touch2Start] }),
      );
      outside.dispatchEvent(createTouchEvent('touchmove', { touches: [touch1End, touch2End] }));
      outside.dispatchEvent(
        createTouchEvent('touchend', {
          changedTouches: [touch1End, touch2End],
          touches: [],
        }),
      );

      await flushMicrotasks();

      expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      expect(handleOpenChange.mock.calls.length).toBe(0);
    });

    it('does not close when multiple touches move past the drag dismissal threshold', async () => {
      const handleOpenChange = vi.fn();

      await render(DialogRootUpstreamHost, {
        scenario: 'touch-outside',
        modal: false,
        onOpenChange: handleOpenChange,
      });

      const outside = document.querySelector('[data-testid="outside"]') as HTMLElement;
      const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
      const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 }, 2);
      const touch1Move = createTouch(outside, { clientX: 50, clientY: 70 });
      const touch2Move = createTouch(outside, { clientX: 70, clientY: 90 }, 2);

      outside.dispatchEvent(
        createTouchEvent('touchstart', { touches: [touch1Start, touch2Start] }),
      );
      outside.dispatchEvent(createTouchEvent('touchmove', { touches: [touch1Move, touch2Move] }));

      await flushMicrotasks();

      expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      expect(handleOpenChange.mock.calls.length).toBe(0);
    });

    it('closes as soon as a single touch moves past the drag dismissal threshold', async () => {
      const handleOpenChange = vi.fn();

      await render(DialogRootUpstreamHost, {
        scenario: 'touch-outside',
        modal: false,
        onOpenChange: handleOpenChange,
      });

      const outside = document.querySelector('[data-testid="outside"]') as HTMLElement;
      const touchStart = createTouch(outside, { clientX: 50, clientY: 50 });
      const touchMove = createTouch(outside, { clientX: 50, clientY: 70 });

      outside.dispatchEvent(createTouchEvent('touchstart', { touches: [touchStart] }));
      outside.dispatchEvent(createTouchEvent('touchmove', { touches: [touchMove] }));

      await vi.waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBe(null);
      });
      expect(handleOpenChange.mock.calls.length).toBe(1);
      expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
    });
  });

  describe('external scroll lock handoff', () => {
    describe.for([
      {
        name: 'react-remove-scroll, via an attribute and a stylesheet',
        lock: () => {
          const style = document.createElement('style');
          style.textContent = 'body[data-scroll-locked]{overflow:hidden!important;}';
          document.head.appendChild(style);
          document.body.setAttribute('data-scroll-locked', '1');
          return () => {
            style.remove();
            document.body.removeAttribute('data-scroll-locked');
          };
        },
      },
      {
        name: 'silk-hq, via the <body> overflow shorthand',
        lock: () => {
          document.body.style.setProperty('overflow', 'hidden');
          return () => document.body.style.removeProperty('overflow');
        },
      },
      {
        name: 'Ariakit, via <html> overflow longhands',
        lock: () => {
          const { style } = document.documentElement;
          style.setProperty('scrollbar-gutter', 'stable');
          style.setProperty('overflow-x', 'hidden');
          style.setProperty('overflow-y', 'hidden');
          return () => {
            style.removeProperty('scrollbar-gutter');
            style.removeProperty('overflow-x');
            style.removeProperty('overflow-y');
          };
        },
      },
    ])('$name', ({ lock }) => {
      it('keeps the page locked until it takes over, and unlocks on close', async () => {
        const screen = await render(DialogRootUpstreamHost, {
          scenario: 'external-scroll-lock-handoff',
          externalLock: lock,
        });

        expect(`initial: ${isPageLocked()}`).toBe('initial: false');

        await userEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).not.toBe(null);
        });

        // Verify page stays locked before, across, and after the 200ms external unlock handoff
        for (const at of [0, 120, 260, 400]) {
          await new Promise((r) => setTimeout(r, at === 0 ? 0 : 140));
          expect(`t${at}: ${isPageLocked()}`).toBe(`t${at}: true`);
        }

        await userEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
        await vi.waitFor(() => {
          expect(document.querySelector('[role="dialog"]')).toBe(null);
        });
        await vi.waitFor(() => {
          expect(`after close: ${isPageLocked()}`).toBe('after close: false');
        });
      });
    });
  });

  it('returns focus to the menu trigger when a detached dialog trigger unmounts', async () => {
    const screen = await render(DialogRootUpstreamHost, {
      scenario: 'menu-detached-dialog-return-focus',
    });

    const menuTrigger = screen.getByRole('button', { name: 'Open menu' });
    await userEvent.click(menuTrigger);

    await vi.waitFor(() => {
      const menu = document.querySelector('[role="menu"]');
      expect(menu).not.toBe(null);
      expect(document.activeElement).toBe(menu);
    });

    await userEvent.click(screen.getByRole('menuitem', { name: 'Open dialog' }));

    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).not.toBe(null);
      expect(document.querySelector('[role="menu"]')).toBe(null);
    });

    await userEvent.keyboard('{Escape}');

    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).toBe(null);
    });
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(menuTrigger.element());
    });
  });

  it('keeps focus trapped when dialog content contains a non-scrollable scroll area', async () => {
    await render(DialogRootUpstreamHost, {
      scenario: 'non-scrollable-scroll-area',
    });

    const popup = document.querySelector('[role="dialog"]') as HTMLElement;
    const outsideBefore = document.querySelector('[data-testid="outside-before"]') as HTMLElement;
    const outsideAfter = document.querySelector('[data-testid="outside-after"]') as HTMLElement;

    await vi.waitFor(() => {
      expect(popup.contains(document.activeElement)).toBe(true);
    });

    await userEvent.keyboard('{Tab}');
    expect(popup.contains(document.activeElement)).toBe(true);

    await userEvent.keyboard('{Tab}');
    expect(popup.contains(document.activeElement)).toBe(true);

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    expect(popup.contains(document.activeElement)).toBe(true);

    expect(document.activeElement).not.toBe(outsideBefore);
    expect(document.activeElement).not.toBe(outsideAfter);
  });

  it('returns focus into the dialog when a close confirmation opened by an outside press closes', async () => {
    const screen = await render(DialogRootUpstreamHost, {
      scenario: 'close-confirmation-return-focus',
    });

    await userEvent.click(screen.getByTestId('trigger'));
    await vi.waitFor(() => {
      expect(document.querySelector('[role="dialog"]')).not.toBe(null);
    });

    const textarea = screen.getByTestId('textarea');
    await userEvent.click(textarea);
    await userEvent.keyboard('x');
    expect(document.activeElement).toBe(textarea.element());

    await userEvent.click(screen.getByTestId('backdrop'), { position: { x: 10, y: 10 } });

    await vi.waitFor(() => {
      const goBack = document.querySelector('[data-testid="go-back"]');
      expect(goBack).not.toBe(null);
      expect(document.activeElement).toBe(goBack);
    });

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="go-back"]')).toBe(null);
    });
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(textarea.element());
    });
  });

  it('does not leak a non-modal popup field into an unrelated dialog return focus', async () => {
    const screen = await render(DialogRootUpstreamHost, {
      scenario: 'nonmodal-field-no-leak',
    });

    const field = screen.getByTestId('nonmodal-field');
    await userEvent.click(field);
    expect(document.activeElement).toBe(field.element());

    await userEvent.click(screen.getByTestId('surface'));

    await vi.waitFor(() => {
      const goBack = document.querySelector('[data-testid="go-back"]');
      expect(goBack).not.toBe(null);
      expect(document.activeElement).toBe(goBack);
    });

    await userEvent.keyboard('{Enter}');

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="go-back"]')).toBe(null);
    });

    await flushMicrotasks();
    expect(document.activeElement).not.toBe(field.element());
  });
});
