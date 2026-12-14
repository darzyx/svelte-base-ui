import { render, fireEvent, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { REASONS } from '../internals/reasons.js';
import PopupConformanceHost from './__fixtures__/PopupConformanceHost.svelte';

export type PopupConformanceKind =
  | 'popover'
  | 'dialog'
  | 'alert-dialog'
  | 'tooltip'
  | 'preview-card'
  | 'menu'
  | 'select'
  | 'combobox';

export interface PopupConformanceConfig {
  kind: PopupConformanceKind;
  triggerMouseAction: 'click' | 'hover';
  expectedPopupRole?: string;
  expectedAriaHasPopupValue?: string;
  alwaysMounted?: 'only-after-open';
  combobox?: boolean;
  openReason?: string;
  /** AlertDialog does not close on Escape by default in Base UI (matching ARIA alertdialog). */
  escapeCloses?: boolean;
}

function getTrigger() {
  return screen.getByTestId('trigger');
}

function getPopup() {
  return screen.queryByTestId('popup');
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

/**
 * Svelte 5 port of upstream `popupConformanceTests` (unit / JSDOM portion).
 * Animation & `onOpenChangeComplete` real-browser tests live in `popup-conformance.browser.test.ts`.
 */
export function describePopupConformance(config: PopupConformanceConfig): void {
  const {
    kind,
    triggerMouseAction,
    expectedPopupRole,
    expectedAriaHasPopupValue = expectedPopupRole,
    alwaysMounted,
    combobox = false,
    openReason = triggerMouseAction === 'click' ? REASONS.triggerPress : REASONS.triggerHover,
    escapeCloses = true,
  } = config;

  const baseProps = (overrides: Record<string, any> = {}) => ({
    kind,
    controlled: overrides.controlled ?? false,
    root: overrides.root ?? {},
    trigger: {
      'data-testid': 'trigger',
      ...(triggerMouseAction === 'hover' ? { delay: 0 } : {}),
      ...(overrides.trigger ?? {}),
    },
    popup: {
      'data-testid': 'popup',
      ...(overrides.popup ?? {}),
    },
    portal: overrides.portal ?? {},
    positioner: overrides.positioner ?? {},
  });

  const openWithTrigger = async (user: ReturnType<typeof userEvent.setup>) => {
    const trigger = getTrigger();
    if (triggerMouseAction === 'click') {
      await user.click(trigger);
    } else {
      await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await flushMicrotasks();
    }
  };

  const expectPopupClosed = () => {
    if (alwaysMounted) {
      const popup = getPopup();
      if (popup) {
        expect(popup).toHaveAttribute('data-closed');
      }
    } else {
      expect(getPopup()).toBe(null);
    }
  };

  describe('Popup conformance', () => {
    describe('controlled mode', () => {
      it('opens the popup with the `open` prop', async () => {
        const { rerender } = render(
          PopupConformanceHost,
          baseProps({ root: { open: false }, controlled: true }),
        );
        expect(getPopup()).toBe(null);

        await rerender(baseProps({ root: { open: true }, controlled: true }));
        expect(getPopup()).not.toBe(null);
      });
    });

    describe('prop: defaultOpen', () => {
      it('opens initially and remains uncontrolled', async () => {
        const user = userEvent.setup();
        render(PopupConformanceHost, baseProps({ root: { defaultOpen: true } }));
        expect(getPopup()).toBeVisible();

        if (escapeCloses) {
          await user.keyboard('{Escape}');
          await waitFor(expectPopupClosed);
        }
      });

      it('is ignored when `open={false}` is passed', () => {
        render(
          PopupConformanceHost,
          baseProps({ root: { defaultOpen: true, open: false }, controlled: true }),
        );
        expect(getPopup()).toBe(null);
      });

      it('is ignored when `open={true}` is passed (locked binding), so Escape cannot close', async () => {
        const user = userEvent.setup();
        render(
          PopupConformanceHost,
          baseProps({ root: { defaultOpen: true, open: true }, controlled: true }),
        );
        expect(getPopup()).toBeVisible();

        await user.keyboard('{Escape}');
        await flushMicrotasks();
        expect(getPopup()).toBeVisible();
      });
    });

    describe('prop: onOpenChange', () => {
      it('is called with the new open state and the change details', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn();
        render(
          PopupConformanceHost,
          baseProps({ root: { onOpenChange: handleOpenChange } }),
        );
        expect(handleOpenChange).not.toHaveBeenCalled();

        await openWithTrigger(user);
        await waitFor(() => {
          expect(handleOpenChange).toHaveBeenCalledTimes(1);
        });
        await waitFor(() => {
          expect(getPopup()).toBeVisible();
        });
        expect(handleOpenChange).toHaveBeenCalledTimes(1);
        expect(handleOpenChange).toHaveBeenNthCalledWith(
          1,
          true,
          expect.objectContaining({ reason: openReason, trigger: getTrigger() }),
        );

        if (escapeCloses) {
          await user.keyboard('{Escape}');
          await waitFor(expectPopupClosed);
          expect(handleOpenChange).toHaveBeenCalledTimes(2);
          expect(handleOpenChange).toHaveBeenNthCalledWith(
            2,
            false,
            expect.objectContaining({ reason: REASONS.escapeKey }),
          );
        }
      });

      it('keeps the popup closed when the open change is canceled', async () => {
        const user = userEvent.setup();
        const handleOpenChange = vi.fn((nextOpen: boolean, eventDetails: any) => {
          if (nextOpen) {
            eventDetails.cancel();
          }
        });
        render(
          PopupConformanceHost,
          baseProps({ root: { onOpenChange: handleOpenChange } }),
        );

        await openWithTrigger(user);
        await waitFor(() => {
          expect(handleOpenChange).toHaveBeenCalledTimes(1);
        });
        await flushMicrotasks();

        expect(handleOpenChange).toHaveBeenCalledTimes(1);
        expect(handleOpenChange).toHaveBeenNthCalledWith(
          1,
          true,
          expect.objectContaining({ reason: openReason, trigger: getTrigger() }),
        );
        expectPopupClosed();
        expect(getTrigger()).not.toHaveAttribute('data-popup-open');
      });
    });

    if (expectedPopupRole || triggerMouseAction === 'click') {
      describe('ARIA attributes', () => {
        if (expectedPopupRole) {
          it(`has the ${expectedPopupRole} role on the popup`, () => {
            render(
              PopupConformanceHost,
              baseProps({ root: { open: true }, controlled: true }),
            );
            expect(getPopup()).toHaveAttribute('role', expectedPopupRole);
          });
        }

        if (triggerMouseAction === 'click') {
          it('has the `aria-controls` attribute on the trigger', () => {
            render(
              PopupConformanceHost,
              baseProps({ root: { open: true }, controlled: true }),
            );
            const trigger = getTrigger();
            const popup = getPopup();
            if (combobox) {
              // Combobox.List owns the listbox id referenced by aria-controls
              const listbox = screen.getByRole('listbox');
              expect(trigger).toHaveAttribute('aria-controls', listbox.id);
            } else {
              expect(trigger).toHaveAttribute('aria-controls', popup?.id);
            }
          });

          it('opens on trigger click and sets `aria-expanded` on the trigger', async () => {
            const user = userEvent.setup();
            render(PopupConformanceHost, baseProps());
            const trigger = getTrigger();
            expect(getPopup()).toBe(null);
            expect(trigger).toHaveAttribute('aria-expanded', 'false');

            await user.click(trigger);
            await waitFor(() => {
              expect(getPopup()).toHaveAttribute('data-open', '');
            });
            expect(trigger).toHaveAttribute('aria-expanded', 'true');
          });

          if (expectedAriaHasPopupValue) {
            it('has the `aria-haspopup` attribute on the trigger', async () => {
              const { rerender } = render(
                PopupConformanceHost,
                baseProps({ root: { open: false }, controlled: true }),
              );
              expect(getTrigger()).toHaveAttribute('aria-haspopup', expectedAriaHasPopupValue);

              await rerender(baseProps({ root: { open: true }, controlled: true }));
              expect(getTrigger()).toHaveAttribute('aria-haspopup', expectedAriaHasPopupValue);
            });
          }

          if (!combobox) {
            it('allows a custom `id` prop on the popup and wires `aria-controls`', () => {
              render(
                PopupConformanceHost,
                baseProps({
                  root: { open: true },
                  popup: { id: 'CustomPopupTestId' },
                  controlled: true,
                }),
              );
              expect(getPopup()).toHaveAttribute('id', 'CustomPopupTestId');
              expect(getTrigger()).toHaveAttribute('aria-controls', 'CustomPopupTestId');
            });
          }
        }
      });
    }
  });
}
