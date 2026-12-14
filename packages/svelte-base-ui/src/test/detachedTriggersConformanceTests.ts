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

  describe(`Detached triggers conformance (${kind})`, () => {
    describe.each([{ mode: 'contained' as const }, { mode: 'detached' as const }])(
      'mode: $mode',
      ({ mode }) => {
        it('sets the payload of the active trigger and switches between triggers reusing the popup DOM', async () => {
          const user = userEvent.setup();
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, { kind, mode, handle });

          const t1 = screen.getByTestId('trigger-1');
          const t2 = screen.getByTestId('trigger-2');
          expect(screen.queryByTestId('popup')).toBe(null);

          await openTrigger(user, t1);
          const popup1 = await screen.findByTestId('popup');
          expect(screen.getByTestId('content')).toHaveTextContent('1');
          expect(t1).toHaveAttribute('data-popup-open');
          expect(t2).not.toHaveAttribute('data-popup-open');
          if (ariaExpanded) {
            expect(t1).toHaveAttribute('aria-expanded', 'true');
            expect(t2).toHaveAttribute('aria-expanded', 'false');
          }

          // Switch directly to trigger 2
          if (openInteraction === 'hover') {
            t2.focus();
          } else {
            await openTrigger(user, t2);
          }

          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expect(screen.getByTestId('popup')).toBe(popup1);
          expect(t2).toHaveAttribute('data-popup-open');
          expect(t1).not.toHaveAttribute('data-popup-open');
        });

        it('marks the trigger matching a controlled `triggerId` as active', async () => {
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, {
            kind,
            mode,
            handle,
            rootProps: { open: true, triggerId: 'trigger-2' },
          });

          const t1 = screen.getByTestId('trigger-1');
          const t2 = screen.getByTestId('trigger-2');
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expect(t2).toHaveAttribute('data-popup-open');
          expect(t1).not.toHaveAttribute('data-popup-open');
        });

        it('opens initially with the payload of a non-first `defaultTriggerId`', async () => {
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          render(DetachedTriggersHost, {
            kind,
            mode,
            handle,
            rootProps: { defaultOpen: true, defaultTriggerId: 'trigger-2' },
          });

          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });
          expect(screen.getByTestId('trigger-2')).toHaveAttribute('data-popup-open');
          expect(screen.getByTestId('trigger-1')).not.toHaveAttribute('data-popup-open');
        });

        it('allows controlling open state and active trigger programmatically via props', async () => {
          const handle = mode === 'detached' ? createHandleFor(kind) : undefined;
          const { rerender } = render(DetachedTriggersHost, {
            kind,
            mode,
            handle,
            rootProps: { open: false, triggerId: null },
          });
          expect(screen.queryByTestId('popup')).toBe(null);

          await rerender({
            kind,
            mode,
            handle,
            rootProps: { open: true, triggerId: 'trigger-1' },
          });
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('1');
          });

          await rerender({
            kind,
            mode,
            handle,
            rootProps: { open: true, triggerId: 'trigger-2' },
          });
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('2');
          });

          await rerender({
            kind,
            mode,
            handle,
            rootProps: { open: false, triggerId: null },
          });
          await waitFor(() => {
            expect(screen.queryByTestId('popup')).toBe(null);
          });
        });

        if (kind === 'popover' || kind === 'tooltip' || kind === 'preview-card' || kind === 'menu') {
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

            await openTrigger(user, screen.getByTestId('trigger-1'));
            await waitFor(() => {
              expect(screen.getByTestId('content')).toHaveTextContent('1');
            });

            if (openInteraction === 'hover') {
              screen.getByTestId('trigger-2').focus();
            } else {
              await openTrigger(user, screen.getByTestId('trigger-2'));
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
        handle.open('trigger-2');
        await waitFor(() => {
          expect(screen.getByTestId('content')).toHaveTextContent('2');
        });
        expect(handle.isOpen).toBe(true);
        expect(screen.getByTestId('trigger-2')).toHaveAttribute('data-popup-open');

        handle.close();
        await waitFor(() => {
          expect(screen.queryByTestId('popup')).toBe(null);
        });
        expect(handle.isOpen).toBe(false);
      });

      if (throwOnMissingTrigger) {
        it('throws when opened with an unregistered trigger id', () => {
          const handle = createHandleFor(kind);
          render(DetachedTriggersHost, { kind, mode: 'detached', handle });

          expect(() => handle.open('missing-trigger')).toThrow(/missing-trigger/);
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
            expect(warnSpy).toHaveBeenCalled();
          } finally {
            warnSpy.mockRestore();
          }
        });
      }

      it('ignores imperative calls while no root is attached and follows root across remounts', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
          const handle = createHandleFor(kind);
          const { rerender } = render(DetachedTriggersHost, {
            kind,
            mode: 'detached',
            handle,
            rootMounted: false,
          });

          handle.open('trigger-1');
          expect(screen.queryByTestId('popup')).toBe(null);
          expect(handle.isOpen).toBe(false);

          await rerender({
            kind,
            mode: 'detached',
            handle,
            rootMounted: true,
          });

          handle.open('trigger-1');
          await waitFor(() => {
            expect(screen.getByTestId('content')).toHaveTextContent('1');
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

        await openTrigger(user, screen.getByTestId('trigger-2'));
        await waitFor(() => {
          expect(screen.getByTestId('content')).toHaveTextContent('2');
        });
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

        await openTrigger(user, screen.getByTestId('trigger-1'));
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
          await openTrigger(user, screen.getByTestId('trigger-1'));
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
