import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { InteractionType } from '../floating/types.js';
import PopupFocusPropsHost from './__fixtures__/PopupFocusPropsHost.svelte';

export type PopupFocusPropsKind =
  'dialog-modal' | 'dialog-non-modal' | 'popover' | 'menu' | 'select';

export interface FocusTargets {
  readonly outside: { readonly current: HTMLInputElement | null };
  readonly inside: { readonly current: HTMLInputElement | null };
}

export interface PopupFocusPropsConfig {
  kind: PopupFocusPropsKind;
  initialFocus?: boolean;
  triggerRole?: 'button' | 'combobox';
  mouseCloseType?: InteractionType;
}

/**
 * Svelte 5 port of upstream `popupFocusPropsTests.tsx`.
 * Tests value resolution of `initialFocus` and `finalFocus` (elements, getters/refs,
 * functions returning element/true/null/false/undefined, and interaction type reporting).
 */
export function describePopupFocusProps(config: PopupFocusPropsConfig): void {
  const {
    kind,
    initialFocus: testInitialFocus = true,
    triggerRole = 'button',
    mouseCloseType = 'mouse',
  } = config;

  const getTrigger = () =>
    triggerRole === 'combobox'
      ? screen.getByRole('combobox')
      : screen.getByRole('button', { name: 'Open' });

  const expectClosed = () => {
    expect(getTrigger()).toHaveAttribute('aria-expanded', 'false');
  };

  async function findCloseControl() {
    if (kind === 'select') {
      return screen.findByRole('option', { name: 'Close' });
    }
    return screen.findByText('Close');
  }

  async function closeWithPointer(user: ReturnType<typeof userEvent.setup>) {
    const close = await findCloseControl();
    await user.click(close);
  }

  describe(`Popup focus props (${kind})`, () => {
    if (testInitialFocus) {
      describe('prop: initialFocus', () => {
        it('focuses the first focusable element by default', async () => {
          const user = userEvent.setup();
          render(PopupFocusPropsHost, { kind, withPopupInputs: true });

          await user.click(getTrigger());
          await waitFor(() => {
            expect(screen.getByTestId('inside-1')).toHaveFocus();
          });
        });

        it('focuses the element of a ref / getter', async () => {
          const user = userEvent.setup();
          render(PopupFocusPropsHost, {
            kind,
            withPopupInputs: true,
            makeInitialFocus:
              ({ inside }: FocusTargets) =>
              () =>
                inside.current,
          });

          await user.click(getTrigger());
          await waitFor(() => {
            expect(screen.getByTestId('inside-2')).toHaveFocus();
          });
        });

        it.each([
          {
            name: 'an element',
            returns: ({ inside }: FocusTargets) => inside.current,
            focused: 'inside-2',
          },
          { name: 'true', returns: () => true, focused: 'inside-1' },
          { name: 'null', returns: () => null, focused: 'inside-1' },
        ])(
          'focuses the right element when a function returns $name',
          async ({ returns, focused }) => {
            const user = userEvent.setup();
            const spy = vi.fn();
            render(PopupFocusPropsHost, {
              kind,
              withPopupInputs: true,
              makeInitialFocus: (targets: FocusTargets) => (openType: InteractionType) => {
                spy(openType);
                return returns(targets);
              },
            });

            await user.click(getTrigger());
            await waitFor(() => {
              expect(screen.getByTestId(focused)).toHaveFocus();
            });
            expect(spy).toHaveBeenCalledTimes(1);
          },
        );

        it('does not move focus when `false`', async () => {
          const user = userEvent.setup();
          render(PopupFocusPropsHost, {
            kind,
            withPopupInputs: true,
            makeInitialFocus: () => false,
          });

          const trigger = getTrigger();
          await user.click(trigger);
          await screen.findByText('Close');
          await Promise.resolve();

          expect(trigger).toHaveFocus();
        });

        it('passes the interaction type to a function, and does nothing when it returns undefined', async () => {
          const user = userEvent.setup();
          const spy = vi.fn();
          render(PopupFocusPropsHost, {
            kind,
            withPopupInputs: true,
            makeInitialFocus:
              ({ inside }: FocusTargets) =>
              (openType: InteractionType) => {
                spy(openType);
                return openType === 'keyboard' ? inside.current : undefined;
              },
          });

          const trigger = getTrigger();

          await user.click(trigger);
          await waitFor(() => {
            expect(spy).toHaveBeenLastCalledWith('mouse');
          });
          expect(trigger).toHaveFocus();

          await user.keyboard('{Escape}');
          await waitFor(expectClosed);

          trigger.focus();
          await user.keyboard('{Enter}');
          await waitFor(() => {
            expect(screen.getByTestId('inside-2')).toHaveFocus();
          });
          expect(spy).toHaveBeenLastCalledWith('keyboard');

          await user.keyboard('{Escape}');
          await waitFor(expectClosed);

          await fireEvent.pointerDown(trigger, { pointerType: 'touch' });
          await fireEvent.click(trigger, { detail: 1 });
          await waitFor(() => {
            expect(spy).toHaveBeenLastCalledWith('touch');
          });
          expect(spy).toHaveBeenCalledTimes(3);
        });

        it('is not called again when the popup closes', async () => {
          const user = userEvent.setup();
          const spy = vi.fn();
          render(PopupFocusPropsHost, {
            kind,
            withPopupInputs: true,
            makeInitialFocus:
              ({ inside }: FocusTargets) =>
              () => {
                spy();
                return inside.current;
              },
          });

          await user.click(getTrigger());
          await waitFor(() => {
            expect(screen.getByTestId('inside-2')).toHaveFocus();
          });
          expect(spy).toHaveBeenCalledTimes(1);

          await closeWithPointer(user);
          await waitFor(() => {
            expect(getTrigger()).toHaveFocus();
          });
          expect(spy).toHaveBeenCalledTimes(1);
        });
      });
    }

    describe('prop: finalFocus', () => {
      it('focuses the trigger by default', async () => {
        const user = userEvent.setup();
        render(PopupFocusPropsHost, { kind });

        await user.click(getTrigger());
        await closeWithPointer(user);

        await waitFor(() => {
          expect(getTrigger()).toHaveFocus();
        });
      });

      it('focuses the element of a ref / getter', async () => {
        const user = userEvent.setup();
        render(PopupFocusPropsHost, {
          kind,
          makeFinalFocus:
            ({ outside }: FocusTargets) =>
            () =>
              outside.current,
        });

        await user.click(getTrigger());
        await closeWithPointer(user);

        await waitFor(() => {
          expect(screen.getByTestId('outside-target')).toHaveFocus();
        });
      });

      it.each([
        {
          name: 'an element',
          returns: ({ outside }: FocusTargets) => outside.current,
          getFocused: () => screen.getByTestId('outside-target'),
        },
        { name: 'true', returns: () => true, getFocused: getTrigger },
        { name: 'null', returns: () => null, getFocused: getTrigger },
      ])(
        'focuses the right element when a function returns $name',
        async ({ returns, getFocused }) => {
          const user = userEvent.setup();
          const spy = vi.fn();
          render(PopupFocusPropsHost, {
            kind,
            makeFinalFocus: (targets: FocusTargets) => (closeType: InteractionType) => {
              spy(closeType);
              return returns(targets);
            },
          });

          await user.click(getTrigger());
          await closeWithPointer(user);

          await waitFor(() => {
            expect(getFocused()).toHaveFocus();
          });
          expect(spy).toHaveBeenCalledTimes(1);
        },
      );

      it('does not move focus when `false`', async () => {
        const user = userEvent.setup();
        render(PopupFocusPropsHost, {
          kind,
          makeFinalFocus: () => false,
        });

        await user.click(getTrigger());
        await closeWithPointer(user);
        await waitFor(expectClosed);
        await Promise.resolve();

        expect(getTrigger()).not.toHaveFocus();
        expect(document.body).toHaveFocus();
      });

      it('passes the close type to a function', async () => {
        const user = userEvent.setup();
        const spy = vi.fn();
        render(PopupFocusPropsHost, {
          kind,
          makeFinalFocus:
            ({ outside }: FocusTargets) =>
            (closeType: InteractionType) => {
              spy(closeType);
              return closeType === 'keyboard' ? outside.current : true;
            },
        });

        const trigger = getTrigger();
        await user.click(trigger);

        const close = await findCloseControl();
        await fireEvent.pointerDown(close, { pointerType: 'mouse' });
        await fireEvent.click(close, { detail: 1 });
        await waitFor(expectClosed);
        await waitFor(() => {
          expect(trigger).toHaveFocus();
        });
        expect(spy).toHaveBeenNthCalledWith(1, mouseCloseType);

        await user.click(trigger);
        await findCloseControl();
        await user.keyboard('{Escape}');
        await waitFor(() => {
          expect(screen.getByTestId('outside-target')).toHaveFocus();
        });
        expect(spy).toHaveBeenNthCalledWith(2, 'keyboard');
        expect(spy).toHaveBeenCalledTimes(2);
      });
    });
  });
}
