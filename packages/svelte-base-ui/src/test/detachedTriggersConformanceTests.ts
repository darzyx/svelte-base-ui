import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlertDialog } from '../alert-dialog/index.js';
import { Dialog } from '../dialog/index.js';
import { Menu } from '../menu/index.js';
import { Popover } from '../popover/index.js';
import { PreviewCard } from '../preview-card/index.js';
import { Tooltip } from '../tooltip/index.js';
import DetachedTriggersHost from './__fixtures__/DetachedTriggersHost.svelte';

export type DetachedTriggersKind =
  | 'dialog'
  | 'alert-dialog'
  | 'popover'
  | 'tooltip'
  | 'preview-card'
  | 'menu';

export interface DetachedTriggersConformanceConfig {
  kind: DetachedTriggersKind;
  openInteraction: 'click' | 'hover' | 'focus';
  ariaExpanded?: boolean;
  throwOnMissingTrigger?: boolean;
}

function createHandleFor(kind: DetachedTriggersKind) {
  switch (kind) {
    case 'dialog':
      return Dialog.createHandle<number>();
    case 'alert-dialog':
      return AlertDialog.createHandle<number>();
    case 'popover':
      return Popover.createHandle<number>();
    case 'tooltip':
      return Tooltip.createHandle<number>();
    case 'preview-card':
      return PreviewCard.createHandle<number>();
    case 'menu':
      return Menu.createHandle<number>();
  }
  throw new Error(`Unsupported detached triggers kind: ${String(kind)}`);
}

/**
 * Svelte 5 port of upstream `detachedTriggersConformanceTests.tsx`.
 * Verifies contained & detached multi-trigger registration, payload switching, DOM reuse,
 * controlled `triggerId`, `defaultTriggerId`, imperative handle `open`/`close`, missing trigger handling,
 * root unmount/remount ownership, and trigger declared after root.
 */
export function describeDetachedTriggersConformance(
  config: DetachedTriggersConformanceConfig,
): void {
  const {
    kind,
    openInteraction,
    ariaExpanded = true,
    throwOnMissingTrigger = kind !== 'dialog' && kind !== 'alert-dialog',
  } = config;

  const hasClosePart = kind === 'dialog' || kind === 'alert-dialog' || kind === 'popover';
  const hasPositioner =
    kind === 'popover' || kind === 'tooltip' || kind === 'preview-card' || kind === 'menu';

  function getTrigger(number: number): HTMLElement {
    return screen.getByTestId(`trigger-${number}`);
  }

  async function openTrigger(
    user: ReturnType<typeof userEvent.setup>,
    trigger: HTMLElement,
  ): Promise<void> {
    if (openInteraction === 'click') {
      await user.click(trigger);
    } else if (openInteraction === 'hover') {
      await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
    } else {
      trigger.focus();
    }
  }

  async function closeTrigger(
    user: ReturnType<typeof userEvent.setup>,
    trigger: HTMLElement,
  ): Promise<void> {
    if (openInteraction === 'click') {
      if (hasClosePart) {
        await user.click(screen.getByText('Close popup'));
      } else {
        await user.keyboard('{Escape}');
      }
    } else if (openInteraction === 'hover') {
      await fireEvent.mouseLeave(trigger);
    } else {
      trigger.blur();
    }
  }

  function expectActiveTrigger(activeNumber: number | null, triggerCount = 2): void {
    const popupId = activeNumber === null ? null : screen.getByTestId('popup').id;

    for (let number = 1; number <= triggerCount; number += 1) {
      const trigger = getTrigger(number);
      const active = number === activeNumber;

      if (active) {
        expect(trigger).toHaveAttribute('data-popup-open');
      } else {
        expect(trigger).not.toHaveAttribute('data-popup-open');
      }

      if (ariaExpanded) {
        expect(trigger).toHaveAttribute('aria-expanded', String(active));
        if (active) {
          expect(popupId).not.toBe('');
          expect(trigger).toHaveAttribute('aria-controls', popupId);
        } else if (popupId !== null) {
          expect(trigger).not.toHaveAttribute('aria-controls');
        }
      }
    }
  }

  async function expectPositionerAlignedWith(trigger: HTMLElement): Promise<void> {
    if (!hasPositioner) return;
    await waitFor(() => {
      expect(
        Math.abs(
          screen.getByTestId('positioner').getBoundingClientRect().left -
            trigger.getBoundingClientRect().left,
        ),
      ).toBeLessThanOrEqual(1);
    });
  }

  function countWarnings(warnSpy: { mock: { calls: unknown[][] } }, text: string): number {
    return warnSpy.mock.calls.filter(
      ([message]) => typeof message === 'string' && message.includes(text),
    ).length;
  }

  describe(`Detached triggers conformance (${kind})`, () => {
    describe.each([{ mode: 'contained' as const }, { mode: 'detached' as const }])(
      'mode: $mode',
      ({ mode }) => {
        it('opens with any trigger and marks only that trigger as active', async () => {
          const user = userEvent.setup();
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, { kind, mode, handle, triggerCount: 3 });

          expect(screen.queryByTestId('popup')).toBe(null);
          expectActiveTrigger(null, 3);

          for (const number of [1, 2, 3]) {
            const trigger = getTrigger(number);

            await openTrigger(user, trigger);
            await waitFor(() => {
              expect(screen.getByTestId('popup')).toBeVisible();
            });
            expectActiveTrigger(number, 3);

            await closeTrigger(user, trigger);
            await waitFor(() => {
              expect(screen.queryByTestId('popup')).toBe(null);
            });
            expectActiveTrigger(null, 3);
          }
        });

        it('sets the payload of the active trigger and switches between triggers reusing the popup DOM', async () => {
          const user = userEvent.setup();
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, { kind, mode, handle });

          const t1 = getTrigger(1);
          const t2 = getTrigger(2);
          expect(screen.queryByTestId('popup')).toBe(null);

          await openTrigger(user, t1);
          const popup1 = await screen.findByTestId('popup');
          const positioner1 = screen.queryByTestId('positioner');
          expect(screen.getByTestId('content')).toHaveTextContent('1');
          expect(screen.getByTestId('root-payload')).toHaveTextContent('1');
          expectActiveTrigger(1);

          // Switch directly to trigger 2
          if (openInteraction === 'hover') {
            t2.focus();
          } else {
            await openTrigger(user, t2);
          }

          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expect(screen.getByTestId('root-payload')).toHaveTextContent('2');
          expect(screen.getByTestId('popup')).toBe(popup1);
          expect(screen.queryByTestId('positioner')).toBe(positioner1);
          expectActiveTrigger(2);
        });

        it('marks the trigger matching a controlled `triggerId` as active', async () => {
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, {
            kind,
            mode,
            handle,
            rootProps: { open: true, triggerId: 'trigger-2' },
          });

          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expectActiveTrigger(2);
        });

        it('opens initially with the payload of a non-first `defaultTriggerId`', async () => {
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, {
            kind,
            mode,
            handle,
            triggerCount: 3,
            rootProps: { defaultOpen: true, defaultTriggerId: 'trigger-2' },
          });

          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expectActiveTrigger(2, 3);
        });

        it('allows controlling open state and active trigger programmatically via props', async () => {
          const user = userEvent.setup();
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, {
            kind,
            mode,
            handle,
            programmaticControls: true,
            positionerProps: { side: 'bottom', align: 'start' },
          });

          const openTrigger1 = screen.getByRole('button', { name: 'Open Trigger 1' });
          const openTrigger2 = screen.getByRole('button', { name: 'Open Trigger 2' });
          const closeExternally = screen.getByRole('button', { name: 'Close externally' });

          expect(screen.queryByTestId('popup')).toBe(null);

          await user.click(openTrigger1);
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('1');
          });
          expectActiveTrigger(1);
          await expectPositionerAlignedWith(getTrigger(1));

          await user.click(openTrigger2);
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expectActiveTrigger(2);
          await expectPositionerAlignedWith(getTrigger(2));

          if (hasClosePart) {
            await user.click(screen.getByText('Close popup'));
            await waitFor(() => {
              expect(screen.queryByTestId('popup')).toBe(null);
            });
            await waitFor(() => {
              expect(openTrigger2).toHaveFocus();
            });
          } else {
            await user.click(closeExternally);
            await waitFor(() => {
              expect(screen.queryByTestId('popup')).toBe(null);
            });
          }
          expectActiveTrigger(null);
        });

        if (hasPositioner) {
          it('does not leave an inline scale style on the popup after switching triggers', async () => {
            const user = userEvent.setup();
            const onOpenChange = vi.fn();
            const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
            render(DetachedTriggersHost, {
              kind,
              mode,
              handle,
              withViewport: true,
              rootProps: { onOpenChange },
            });

            await openTrigger(user, getTrigger(1));
            await waitFor(() => {
              expect(screen.getByTestId('content')).toHaveTextContent('1');
            });

            if (openInteraction === 'hover') {
              getTrigger(2).focus();
            } else {
              await openTrigger(user, getTrigger(2));
            }
            await waitFor(() => {
              expect(screen.getByTestId('content')).toHaveTextContent('2');
            });

            expect(onOpenChange).toHaveBeenCalled();
            expect(onOpenChange.mock.calls.map(([o]) => o)).not.toContain(false);
            expect(screen.getByTestId('popup').style.scale).toBe('');
          });
        }
      },
    );

    describe('detached handle behavior', () => {
      it('opens by trigger id with its payload and closes imperatively', async () => {
        const handle = createHandleFor(kind);
        render(DetachedTriggersHost, { kind, mode: 'detached', handle });

        expect(screen.queryByTestId('popup')).toBe(null);
        expect(handle.isOpen).toBe(false);

        handle.open('trigger-2');
        await waitFor(() => {
          expect(screen.getByTestId('content')).toHaveTextContent('2');
        });
        expect(handle.isOpen).toBe(true);
        expectActiveTrigger(2);

        handle.close();
        await waitFor(() => {
          expect(screen.queryByTestId('popup')).toBe(null);
        });
        expect(handle.isOpen).toBe(false);
        expectActiveTrigger(null);
      });

      if (throwOnMissingTrigger) {
        it('throws when opened with an unregistered trigger id', () => {
          const handle = createHandleFor(kind);
          render(DetachedTriggersHost, { kind, mode: 'detached', handle });

          expect(() => handle.open('missing-trigger')).toThrow(/missing-trigger/);
          expect(handle.isOpen).toBe(false);
        });
      } else {
        it('opens unassociated with a warning when opened with an unregistered trigger id', async () => {
          const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
          try {
            const handle = createHandleFor(kind);
            render(DetachedTriggersHost, { kind, mode: 'detached', handle });

            handle.open('missing-trigger');
            await waitFor(() => {
              expect(screen.getByTestId('popup')).toBeInTheDocument();
            });
            expect(countWarnings(warnSpy, 'missing-trigger')).toBeGreaterThanOrEqual(1);
            expect(handle.isOpen).toBe(true);
            expectActiveTrigger(null);
          } finally {
            warnSpy.mockRestore();
          }
        });
      }

      it('ignores imperative calls while no root is attached and follows root across remounts', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          const handle = createHandleFor(kind);

          handle.open('trigger-1');
          handle.close();
          expect(handle.isOpen).toBe(false);
          expect(countWarnings(warnSpy, 'no root using this handle is mounted')).toBe(2);

          const { rerender } = render(DetachedTriggersHost, {
            kind,
            mode: 'detached',
            handle,
            rootMounted: true,
          });
          expect(screen.queryByTestId('popup')).toBe(null);
          expect(screen.getByTestId('root-payload')).toHaveTextContent('No payload');

          handle.open('trigger-1');
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('1');
          });
          expect(handle.isOpen).toBe(true);

          // Unmounting the root while open detaches it from the handle.
          await rerender({
            kind,
            mode: 'detached',
            handle,
            rootMounted: false,
          });
          expect(handle.isOpen).toBe(false);
          expect(screen.queryByTestId('popup')).toBe(null);

          warnSpy.mockClear();
          handle.open('trigger-1');
          handle.close();
          expect(handle.isOpen).toBe(false);
          expect(countWarnings(warnSpy, 'no root using this handle is mounted')).toBe(2);

          // A remounted root starts closed, without the previous payload, and is controllable.
          await rerender({
            kind,
            mode: 'detached',
            handle,
            rootMounted: true,
          });
          expect(screen.queryByTestId('popup')).toBe(null);
          expect(screen.getByTestId('root-payload')).toHaveTextContent('No payload');

          handle.open('trigger-2');
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expect(handle.isOpen).toBe(true);
        } finally {
          warnSpy.mockRestore();
        }
      });

      it('registers a detached trigger declared after the root', async () => {
        const user = userEvent.setup();
        const handle = createHandleFor(kind);
        render(DetachedTriggersHost, {
          kind,
          mode: 'detached',
          handle,
          rootFirst: true,
        });

        await openTrigger(user, getTrigger(2));
        await waitFor(() => {
          expect(screen.getByTestId('content')).toHaveTextContent('2');
        });
        expectActiveTrigger(2);
      });

      it.each([
        { name: 'when wrappers are removed', nestings: [3, 2, 1, 0], recreateHandle: false },
        { name: 'when wrappers are added', nestings: [0, 1, 2, 3], recreateHandle: false },
        { name: 'when the handle is recreated', nestings: [1, 1], recreateHandle: true },
        { name: 'when reparented and handle recreated', nestings: [2, 0], recreateHandle: true },
      ])('keeps a detached trigger working $name', async ({ nestings, recreateHandle }) => {
        const user = userEvent.setup();
        let currentHandle = createHandleFor(kind);
        const [initialNesting, ...nextNestings] = nestings;
        const { rerender } = render(DetachedTriggersHost, {
          kind,
          mode: 'detached',
          handle: currentHandle,
          nesting: initialNesting,
        });

        await openTrigger(user, getTrigger(1));
        await waitFor(() => {
          expect(screen.getByTestId('content')).toHaveTextContent('1');
        });
        currentHandle.close();
        await waitFor(() => {
          expect(screen.queryByTestId('popup')).toBe(null);
        });

        for (const nesting of nextNestings) {
          if (recreateHandle) {
            currentHandle = createHandleFor(kind);
          }
          await rerender({
            kind,
            mode: 'detached',
            handle: currentHandle,
            nesting,
          });
          await openTrigger(user, getTrigger(1));
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('1');
          });
          currentHandle.close();
          await waitFor(() => {
            expect(screen.queryByTestId('popup')).toBe(null);
          });
        }
      });
    });
  });
}
