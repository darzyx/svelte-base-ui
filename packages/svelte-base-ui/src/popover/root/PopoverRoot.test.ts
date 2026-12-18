import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync, tick } from 'svelte';
import { PATIENT_CLICK_THRESHOLD } from '../../internals/constants.js';
import { REASONS } from '../../internals/reasons.js';
import { describePopupConformance } from '../../test/popupConformanceTests.js';
import type { PopoverRootActions, PopoverRootChangeEventDetails } from '../types.js';
import PopoverRootScenarios from './__fixtures__/PopoverRootScenarios.svelte';
import PopoverRootV110Scenarios from './__fixtures__/PopoverRootV110Scenarios.svelte';

type PopoverVariantMode = 'contained' | 'detached' | 'multiple-detached';

const OPEN_DELAY = 300;

describe('<Popover.Root />', () => {
  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  describePopupConformance({
    kind: 'popover',
    triggerMouseAction: 'click',
    expectedPopupRole: 'dialog',
  });

  describe.for([
    { name: 'contained triggers', mode: 'contained' as PopoverVariantMode },
    { name: 'detached triggers', mode: 'detached' as PopoverVariantMode },
    { name: 'multiple detached triggers', mode: 'multiple-detached' as PopoverVariantMode },
  ])('when using $name', ({ mode }) => {
    it('should render the children', () => {
      render(PopoverRootScenarios, { scenario: 'basic', mode });

      expect(screen.getByText('Toggle')).not.toBe(null);
    });

    describe('uncontrolled open', () => {
      it('should close when the anchor is clicked twice', async () => {
        render(PopoverRootScenarios, { scenario: 'basic', mode });

        const anchor = screen.getByRole('button', { name: 'Toggle' });

        fireEvent.click(anchor);
        await tick();

        expect(screen.getByText('Content')).not.toBe(null);

        fireEvent.click(anchor);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('rewires dismiss interactions after closing and reopening', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'rewire-dismiss', mode });

        const trigger = screen.getByTestId('trigger');

        await user.click(trigger);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        await user.keyboard('{Escape}');
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });

        await user.click(trigger);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        fireEvent.click(document.body);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
      });
    });

    describe('controlled open', () => {
      it('should call onChange when the open state changes', async () => {
        const handleChange = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'controlled-onchange',
          mode,
          onOpenChange: (prevOpen: boolean) => handleChange(prevOpen),
        });

        expect(screen.queryByText('Content')).toBe(null);

        const anchor = screen.getByRole('button', { name: 'Toggle' });

        fireEvent.click(anchor);
        await tick();

        expect(screen.getByText('Content')).not.toBe(null);

        fireEvent.click(anchor);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
        expect(handleChange.mock.calls.length).toBe(2);
        expect(handleChange.mock.calls[0][0]).toBe(false);
        expect(handleChange.mock.calls[1][0]).toBe(true);
      });

      it('unmounts on a normal close after preventUnmountOnClose and external reopen', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'controlled-prevent-unmount-reopen', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await user.click(trigger);
        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-popup-open');
        });
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        await user.click(trigger);
        await waitFor(() => {
          expect(trigger).not.toHaveAttribute('data-popup-open');
        });
        expect(screen.queryByText('Content')).not.toBe(null);

        await user.click(screen.getByRole('button', { name: 'Open externally' }));
        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-popup-open');
        });

        await user.click(trigger);
        await waitFor(() => {
          expect(screen.queryByText('Content')).toBe(null);
        });
      });

      it('does not close after hovering out of a popup opened externally', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'controlled-external-hover', mode });

        await user.click(screen.getByRole('button', { name: 'Show' }));

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        const positioner = screen.getByTestId('positioner');

        fireEvent.mouseEnter(positioner);
        fireEvent.mouseLeave(positioner);
        await tick();

        expect(screen.queryByRole('dialog')).not.toBe(null);
      });

      it('closes after hovering out of a popup opened by its trigger', async () => {
        render(PopoverRootScenarios, { scenario: 'controlled-trigger-hover', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.queryByRole('dialog')).not.toBe(null);

        const positioner = screen.getByTestId('positioner');

        fireEvent.mouseEnter(positioner);
        fireEvent.mouseLeave(positioner);
        await tick();

        expect(screen.queryByRole('dialog')).toBe(null);
      });

      it('cleans up the safe polygon handler after a hover-opened popup becomes click-sticky', async () => {
        const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
        const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

        try {
          render(PopoverRootScenarios, { scenario: 'safe-polygon-cleanup', mode });

          const trigger = screen.getByRole('button', { name: 'Toggle' });

          fireEvent.mouseEnter(trigger);
          fireEvent.mouseMove(trigger);
          await tick();

          expect(screen.queryByRole('dialog')).not.toBe(null);

          const positioner = screen.getByTestId('positioner');

          fireEvent.mouseLeave(trigger, { relatedTarget: positioner });
          fireEvent.mouseEnter(positioner);

          let documentMouseMoveHandler: EventListenerOrEventListenerObject | undefined;
          for (let i = addEventListenerSpy.mock.calls.length - 1; i >= 0; i -= 1) {
            const [eventName, listener] = addEventListenerSpy.mock.calls[i];
            if (eventName === 'mousemove') {
              documentMouseMoveHandler = listener;
              break;
            }
          }

          expect(documentMouseMoveHandler).toEqual(expect.any(Function));

          fireEvent.click(trigger);
          await tick();

          fireEvent.mouseLeave(positioner);
          await tick();

          expect(screen.queryByRole('dialog')).not.toBe(null);
          expect(removeEventListenerSpy).toHaveBeenCalledWith(
            'mousemove',
            documentMouseMoveHandler,
          );
        } finally {
          addEventListenerSpy.mockRestore();
          removeEventListenerSpy.mockRestore();
        }
      });
    });

    describe('nested menu interactions', () => {
      it('keeps the popover open when a nested menu opens via Enter using a shared container', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'nested-menu-enter', mode });

        const popoverTrigger = screen.getByRole('button', { name: 'Toggle' });
        popoverTrigger.focus();

        await user.keyboard('{Enter}');
        await screen.findByTestId('popover-popup');

        const nestedTrigger = await screen.findByRole('button', { name: 'Open nested' });
        nestedTrigger.focus();

        await user.keyboard('{Enter}');
        await screen.findByTestId('menu-popup');

        expect(screen.getByTestId('popover-popup')).not.toBe(null);
      });

      it('keeps the popover open when a nested menu opens via pointer using a shared container', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'nested-menu-pointer', mode });

        const popoverTrigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(popoverTrigger);
        await screen.findByTestId('popover-popup');

        const nestedTrigger = await screen.findByRole('button', { name: 'Open nested' });
        await user.click(nestedTrigger);
        await screen.findByTestId('menu-popup');

        const item = await screen.findByText('Item');
        await user.click(item);

        await waitFor(() => {
          expect(screen.getByTestId('popover-popup')).not.toBe(null);
        });
      });
    });

    describe('prop: defaultOpen', () => {
      it('remains uncontrolled, so a trigger click closes it', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'default-open', mode });

        expect(screen.getByText('Content')).not.toBe(null);

        await user.click(screen.getByTestId('trigger'));

        await waitFor(() => {
          expect(screen.queryByText('Content')).toBe(null);
        });
      });

      it('does not close after hovering out of a popup opened without trigger hover', async () => {
        render(PopoverRootScenarios, { scenario: 'default-open-hover', mode });

        expect(screen.getByText('Content')).not.toBe(null);

        const positioner = screen.getByTestId('positioner');

        fireEvent.mouseEnter(positioner);
        fireEvent.mouseLeave(positioner);
        await tick();

        expect(screen.getByText('Content')).not.toBe(null);
      });
    });

    describe('prop: delay', () => {
      it('should open after delay with rest type by default', async () => {
        vi.useFakeTimers();
        try {
          render(PopoverRootScenarios, { scenario: 'delay', mode });

          const anchor = screen.getByRole('button', { name: 'Toggle' });

          fireEvent.mouseEnter(anchor);
          fireEvent.mouseMove(anchor);
          await tick();

          expect(screen.queryByText('Content')).toBe(null);

          await vi.advanceTimersByTimeAsync(100);
          await tick();

          expect(screen.getByText('Content')).not.toBe(null);
        } finally {
          vi.useRealTimers();
        }
      });
    });

    describe('prop: closeDelay', () => {
      it('should close after delay', async () => {
        vi.useFakeTimers();
        try {
          render(PopoverRootScenarios, { scenario: 'close-delay', mode });

          const anchor = screen.getByRole('button', { name: 'Toggle' });

          fireEvent.mouseEnter(anchor);
          fireEvent.mouseMove(anchor);

          await vi.advanceTimersByTimeAsync(OPEN_DELAY);
          await tick();

          expect(screen.getByText('Content')).not.toBe(null);

          fireEvent.mouseLeave(anchor);

          await vi.advanceTimersByTimeAsync(50);
          await tick();

          expect(screen.getByText('Content')).not.toBe(null);

          await vi.advanceTimersByTimeAsync(50);
          await tick();

          expect(screen.queryByText('Content')).toBe(null);
        } finally {
          vi.useRealTimers();
        }
      });
    });

    describe('BaseUIChangeEventDetails', () => {
      it('onOpenChange cancel() prevents closing from a close press without changing the trigger', async () => {
        let closePressTriggerId: string | undefined;

        render(PopoverRootScenarios, {
          scenario: 'cancel-close-press',
          mode,
          onOpenChange: (nextOpen: boolean, eventDetails: PopoverRootChangeEventDetails) => {
            if (!nextOpen && eventDetails.reason === REASONS.closePress) {
              closePressTriggerId = eventDetails.trigger?.id;
              eventDetails.cancel();
            }
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        fireEvent.click(trigger);
        await tick();

        fireEvent.click(screen.getByTestId('close'));
        await tick();

        expect(closePressTriggerId).toBe('trigger-1');
        expect(screen.queryByTestId('close')).not.toBe(null);
      });

      it('unmounts on a later normal close after a preventUnmountOnClose cycle and reopen', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'uncontrolled-prevent-unmount-reopen', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await user.click(trigger);
        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-popup-open');
        });
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        await user.click(trigger);
        await waitFor(() => {
          expect(trigger).not.toHaveAttribute('data-popup-open');
        });
        expect(screen.queryByText('Content')).not.toBe(null);

        await user.click(trigger);
        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-popup-open');
        });

        await user.click(trigger);
        await waitFor(() => {
          expect(screen.queryByText('Content')).toBe(null);
        });
      });
    });

    describe('focus management', () => {
      it('focuses the trigger after the popover is closed but not unmounted', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'focus-keep-mounted-close', mode });

        const toggle = screen.getByRole('button', { name: 'Toggle' });

        await user.click(toggle);
        await tick();

        const close = screen.getByRole('button', { name: 'Close' });
        await user.click(close);

        await waitFor(
          () => {
            expect(toggle).toHaveFocus();
          },
          { timeout: 1500 },
        );
      });

      it('restores temporarily disabled focus before focusing a reopened keepMounted popover', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'focus-keep-mounted-reopen', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await user.click(trigger);

        const inside = await screen.findByTestId('inside');
        await waitFor(() => {
          expect(inside).toHaveFocus();
        });

        await user.tab();

        expect(screen.getByTestId('after')).toHaveFocus();
        await waitFor(() => {
          expect(screen.getByTestId('popover-popup')).not.toHaveAttribute('data-open');
        });

        await user.click(trigger);

        await waitFor(() => {
          expect(inside).toHaveFocus();
        });
      });

      it('does not move focus to the popover when opened with hover', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'focus-hover-no-move', mode });

        const toggle = screen.getByRole('button', { name: 'Toggle' });
        toggle.focus();

        await user.hover(toggle);
        await tick();

        const close = screen.getByRole('button', { name: 'Close' });

        expect(close).not.toBe(null);
        expect(close).not.toHaveFocus();
      });

      it('does not change focus when opened with hover and closed', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'focus-hover-close-no-change', mode });

        const toggle = screen.getByRole('button', { name: 'Toggle' });
        const firstInput = screen.getByTestId('first-input');
        const lastInput = screen.getByTestId('last-input');

        lastInput.focus();

        await user.hover(toggle);
        await tick();

        await user.hover(firstInput);
        await tick();

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });

        expect(lastInput).toHaveFocus();
      });

      describe('with the popup following immediately the only trigger', () => {
        it('moves focus to the element following the trigger, excluding the popup, when tabbing forward from the open popup', async () => {
          const user = userEvent.setup();
          render(PopoverRootScenarios, { scenario: 'focus-tab-forward-immediate', mode });

          const inputInside = screen.getByTestId('input-inside');
          inputInside.focus();

          await user.tab();

          expect(screen.getByTestId('focus-target')).toHaveFocus();

          await waitFor(() => {
            expect(screen.queryByTestId('popover-popup')).toBe(null);
          });
        });

        it('closes a nested combobox popup when tabbing out of the popover', async () => {
          const user = userEvent.setup();
          render(PopoverRootScenarios, { scenario: 'focus-nested-combobox-tab-forward', mode });

          const comboboxInput = screen.getByTestId('combobox-input');
          await waitFor(() => {
            expect(comboboxInput).toHaveFocus();
          });

          await user.click(comboboxInput);
          await tick();

          expect(screen.getByRole('listbox')).toBeVisible();

          await user.tab();

          expect(screen.getByTestId('focus-target')).toHaveFocus();

          await waitFor(() => {
            expect(screen.getByTestId('popover-popup')).toHaveAttribute('data-closed');
          });

          await waitFor(() => {
            expect(screen.queryByRole('listbox')).toBe(null);
          });
        });

        it('closes a nested combobox popup when tabbing backward to the trigger', async () => {
          const user = userEvent.setup();
          render(PopoverRootScenarios, { scenario: 'focus-nested-combobox-tab-backward', mode });

          const comboboxInput = screen.getByTestId('combobox-input');
          await waitFor(() => {
            expect(comboboxInput).toHaveFocus();
          });

          await user.click(comboboxInput);
          await tick();

          expect(screen.getByRole('listbox')).toBeVisible();

          const trigger = screen.getByTestId('trigger');
          expect(trigger).not.toHaveAttribute('aria-hidden', 'true');

          await user.tab({ shift: true });

          expect(trigger).toHaveFocus();

          await waitFor(() => {
            expect(screen.queryByRole('listbox')).toBe(null);
          });
        });
      });

      describe('with focusable elements between the trigger and the popup', () => {
        it('closes and moves focus before the trigger when tabbing backward from the focused trigger', async () => {
          const user = userEvent.setup();
          render(PopoverRootScenarios, { scenario: 'focus-between-shift-tab-trigger', mode });

          await waitFor(() => {
            expect(screen.getByTestId('input-inside')).toHaveFocus();
          });

          const trigger = screen.getByTestId('trigger');
          trigger.focus();

          await user.tab({ shift: true });

          await waitFor(() => {
            expect(screen.getByTestId('before')).toHaveFocus();
          });

          await waitFor(() => {
            expect(screen.queryByTestId('popover-popup')).toBe(null);
          });
        });

        it('moves focus to the element following the trigger when tabbing forward from the open popup', async () => {
          const user = userEvent.setup();
          render(PopoverRootScenarios, { scenario: 'focus-between-tab-forward', mode });

          const inputInside = screen.getByTestId('input-inside');
          inputInside.focus();

          await user.tab();

          await waitFor(() => {
            expect(screen.getByTestId('focus-target')).toHaveFocus();
          });

          await waitFor(() => {
            expect(screen.queryByTestId('popover-popup')).toBe(null);
          });
        });
      });

      describe('with the popup preceding immediately the only trigger', () => {
        it('moves focus to the element following the trigger, excluding the popup, when tabbing forward from the open popup', async () => {
          const user = userEvent.setup();
          render(PopoverRootScenarios, { scenario: 'focus-preceding-tab-forward', mode });

          const inputInside = screen.getByTestId('input-inside');
          inputInside.focus();

          await user.tab();

          expect(screen.getByTestId('focus-target')).toHaveFocus();

          await waitFor(() => {
            expect(screen.queryByTestId('popover-popup')).toBe(null);
          });
        });
      });
    });

    describe('outside press event with backdrops', () => {
      it('uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown', async () => {
        const handleOpenChange = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'outside-press-user-backdrop',
          mode,
          onOpenChange: handleOpenChange,
        });

        const backdrop = screen.getByTestId('backdrop');

        fireEvent.mouseDown(backdrop);
        await tick();
        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(handleOpenChange.mock.calls.length).toBe(0);

        fireEvent.click(backdrop);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(handleOpenChange.mock.calls.length).toBe(1);
      });

      it('uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown', async () => {
        const handleOpenChange = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'outside-press-internal-backdrop',
          mode,
          onOpenChange: handleOpenChange,
        });

        const internalBackdrop = document.querySelector('[role="presentation"]') as HTMLElement;

        fireEvent.mouseDown(internalBackdrop);
        await tick();
        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(handleOpenChange.mock.calls.length).toBe(0);

        fireEvent.click(internalBackdrop);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(handleOpenChange.mock.calls.length).toBe(1);
      });

      it('closing via outside press: works when clicking another element inside the same shadow root', async () => {
        const handleOpenChange = vi.fn();

        const host = document.body.appendChild(document.createElement('div'));
        const shadowRoot = host.attachShadow({ mode: 'open' });
        const container = document.createElement('div');
        shadowRoot.appendChild(container);

        try {
          render(PopoverRootScenarios, {
            props: {
              scenario: 'outside-press-shadow-inside',
              mode,
              onOpenChange: handleOpenChange,
              portalContainer: shadowRoot,
            },
            target: container,
          });

          const outsideButton = shadowRoot.querySelector('[data-testid="outside"]') as HTMLElement;
          const activeTrigger = shadowRoot.querySelector('[aria-expanded="true"]');
          expect(activeTrigger).not.toBe(null);

          fireEvent.click(outsideButton);

          await waitFor(() => {
            expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
          });

          expect(handleOpenChange.mock.calls.length).toBe(1);
          expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
          expect(handleOpenChange.mock.calls[0][1].trigger).toBe(activeTrigger);
        } finally {
          host.remove();
        }
      });

      it('closing via outside press: works when clicking outside the shadow root', async () => {
        const handleOpenChange = vi.fn();

        const host = document.body.appendChild(document.createElement('div'));
        const shadowRoot = host.attachShadow({ mode: 'open' });
        const container = document.createElement('div');
        shadowRoot.appendChild(container);

        try {
          render(PopoverRootScenarios, {
            props: {
              scenario: 'outside-press-shadow-outside',
              mode,
              onOpenChange: handleOpenChange,
              portalContainer: shadowRoot,
            },
            target: container,
          });

          const activeTrigger = shadowRoot.querySelector('[aria-expanded="true"]');
          expect(activeTrigger).not.toBe(null);

          fireEvent.click(document.body);

          await waitFor(() => {
            expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
          });

          expect(handleOpenChange.mock.calls.length).toBe(1);
          expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
          expect(handleOpenChange.mock.calls[0][1].trigger).toBe(activeTrigger);
        } finally {
          host.remove();
        }
      });
    });

    describe('non-modal focus transitions', () => {
      it('closes as soon as focus leaves the popup on pointer down outside', async () => {
        render(PopoverRootScenarios, { scenario: 'non-modal-pointerdown-focus-leave', mode });

        const inside = screen.getByTestId('inside');
        inside.focus();

        const outside = screen.getByTestId('outside');

        fireEvent.pointerDown(outside);
        outside.focus();
        fireEvent.focusOut(inside, { relatedTarget: outside });
        await tick();

        expect(screen.queryByRole('dialog')).toBe(null);
      });
    });

    describe('imperative actions (bind:this)', () => {
      it('unmounts the popover when the `unmount` method is called', async () => {
        const user = userEvent.setup();
        let actions: PopoverRootActions | null = null;

        render(PopoverRootScenarios, {
          scenario: 'actions-unmount',
          mode,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        actions!.unmount();
        await tick();

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
      });

      it('does not repeat closing completion when `unmount` is called after the automatic unmount', async () => {
        const user = userEvent.setup();
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-no-repeat-complete',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        await user.click(trigger);
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

        actions!.unmount();
        await tick();
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('keeps the opt-out when a controlled close is applied asynchronously', async () => {
        const user = userEvent.setup();
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-deferred-close-opt-out',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);
        await waitFor(() => {
          expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });
        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

        actions!.unmount();
        await tick();
        expect(screen.queryByRole('dialog')).toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('ignores `unmount` while the popup is open', async () => {
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-ignore-while-open',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        const popup = screen.getByRole('dialog');

        actions!.unmount();
        await tick();

        expect(screen.getByRole('dialog')).toBe(popup);
        expect(popup).not.toHaveAttribute('data-starting-style');
        expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
      });

      it('unmounts when `close` and `unmount` are called in one batch', async () => {
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-close-and-unmount-batch',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        flushSync(() => {
          actions!.close();
          actions!.unmount();
        });
        await tick();

        expect(screen.queryByRole('dialog')).toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('still unmounts on a later close after `unmount` was called while open', async () => {
        const user = userEvent.setup();
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-unmount-while-open-then-close',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        actions!.unmount();
        await tick();
        expect(screen.queryByRole('dialog')).not.toBe(null);

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
      });

      it('still unmounts on a later close after `unmount` and a reopen in one batch', async () => {
        const user = userEvent.setup();
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-unmount-and-reopen-batch',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        actions!.close();
        await tick();
        expect(screen.queryByRole('dialog')).not.toBe(null);

        actions!.unmount();
        await tick();
        expect(screen.queryByRole('dialog')).not.toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        await waitFor(() => {
          expect(screen.queryByRole('dialog')).toBe(null);
        });
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
      });

      it('completes closing once when `unmount` is called twice in one batch', async () => {
        const user = userEvent.setup();
        let actions: PopoverRootActions | null = null;
        const onOpenChangeComplete = vi.fn();

        render(PopoverRootScenarios, {
          scenario: 'actions-unmount-twice-batch',
          mode,
          onOpenChangeComplete,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        expect(screen.queryByRole('dialog')).not.toBe(null);

        flushSync(() => {
          actions!.unmount();
          actions!.unmount();
        });
        await tick();

        expect(screen.queryByRole('dialog')).toBe(null);
        expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
      });

      it('closes the popover when the `close` method is called', async () => {
        let actions: PopoverRootActions | null = null;

        render(PopoverRootScenarios, {
          scenario: 'actions-close',
          mode,
          onActions: (a: PopoverRootActions | null) => {
            actions = a;
          },
        });

        actions!.close();
        await tick();

        await waitFor(() => {
          expect(screen.queryByText('Content')).toBe(null);
        });
      });
    });

    describe('prop: modal', () => {
      it('should render an internal backdrop when `true`', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'modal-true', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        const positioner = screen.getByTestId('positioner');
        expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
      });

      it('should only render focus guards inside the popup when `true`', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'modal-true-with-close', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        expect(
          trigger.previousElementSibling?.hasAttribute('data-base-ui-focus-guard') ?? false,
        ).toBe(false);
        expect(trigger.nextElementSibling?.hasAttribute('data-base-ui-focus-guard') ?? false).toBe(
          false,
        );
        expect(
          document.querySelectorAll('[data-base-ui-focus-guard][data-type="inside"]'),
        ).toHaveLength(2);
      });

      it('should keep trigger focus guards when `true` without a close part', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'modal-true-without-close', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        expect(trigger.previousElementSibling).toHaveAttribute('data-base-ui-focus-guard');
        expect(trigger.nextElementSibling).toHaveAttribute('data-base-ui-focus-guard');

        screen.getByTestId('input-inside').focus();
        await user.tab();

        expect(screen.getByTestId('focus-target')).toHaveFocus();

        await waitFor(() => {
          expect(screen.queryByTestId('popover-popup')).toBe(null);
        });
      });

      it('should not render an internal backdrop when `false`', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'modal-false', mode });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.click(trigger);

        await waitFor(() => {
          expect(screen.queryByRole('dialog')).not.toBe(null);
        });

        const positioner = screen.getByTestId('positioner');
        expect(positioner.previousElementSibling).toBe(null);
      });

      describe('with openOnHover', () => {
        it('enables modal behavior after a hover-open is clicked', async () => {
          vi.useFakeTimers();
          try {
            render(PopoverRootScenarios, { scenario: 'modal-hover-then-click', mode });

            const trigger = screen.getByRole('button', { name: 'Toggle' });

            fireEvent.mouseEnter(trigger);
            fireEvent.mouseMove(trigger);
            await tick();

            expect(screen.queryByRole('dialog')).not.toBe(null);

            const positioner = screen.getByTestId('positioner');
            expect(positioner.previousElementSibling).toBe(null);

            await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);
            fireEvent.click(trigger);
            await tick();

            expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
          } finally {
            vi.useRealTimers();
          }
        });

        it('reopens on hover after an impatient click is followed by a close button press', async () => {
          vi.useFakeTimers();
          try {
            render(PopoverRootScenarios, { scenario: 'modal-hover-impatient-reopen', mode });

            const trigger = screen.getByRole('button', { name: 'Toggle' });

            fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
            fireEvent.mouseEnter(trigger);
            fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

            await vi.advanceTimersByTimeAsync(100);
            await tick();

            expect(screen.queryByRole('dialog')).not.toBe(null);

            await vi.advanceTimersByTimeAsync(PATIENT_CLICK_THRESHOLD - 1);
            fireEvent.click(trigger);
            await tick();

            fireEvent.click(screen.getByRole('button', { name: 'Close' }));
            await tick();

            expect(screen.queryByRole('dialog')).toBe(null);

            fireEvent.mouseEnter(trigger);
            fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

            await vi.advanceTimersByTimeAsync(100);
            await tick();

            expect(screen.queryByRole('dialog')).not.toBe(null);
          } finally {
            vi.useRealTimers();
          }
        });
      });
    });

    describe('nested popup interactions', () => {
      it('returns focus through nested programmatic popovers in close order', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'nested-programmatic-focus', mode });

        const parentTrigger = screen.getByRole('button', { name: 'Parent trigger' });
        await user.click(parentTrigger);

        await waitFor(() => {
          expect(screen.queryByTestId('parent-popup')).not.toBe(null);
        });

        const childOpener = screen.getByRole('button', {
          name: 'Open child programmatically',
        });
        await user.click(childOpener);

        await waitFor(() => {
          expect(screen.queryByTestId('child-popup')).not.toBe(null);
        });

        await user.click(screen.getByRole('button', { name: 'Close child' }));

        await waitFor(() => {
          expect(screen.queryByTestId('child-popup')).toBe(null);
        });
        expect(childOpener).toHaveFocus();
        expect(screen.queryByTestId('parent-popup')).not.toBe(null);

        await user.click(screen.getByRole('button', { name: 'Close parent' }));

        await waitFor(() => {
          expect(screen.queryByTestId('parent-popup')).toBe(null);
        });
        expect(parentTrigger).toHaveFocus();
      });

      it('keeps the parent popover open when press starts in nested popover and ends outside', async () => {
        render(PopoverRootScenarios, { scenario: 'nested-press-start-inside-end-outside', mode });

        expect(screen.queryByTestId('parent-popup')).not.toBe(null);

        const childTrigger = screen.getByRole('button', { name: 'Child' });
        fireEvent.click(childTrigger);

        const childPopup = await screen.findByTestId('child-popup');
        const outside = screen.getByTestId('outside');

        fireEvent.pointerDown(childPopup, { pointerType: 'mouse', button: 0 });
        fireEvent.click(outside);

        await waitFor(() => {
          expect(screen.queryByTestId('parent-popup')).not.toBe(null);
        });
        expect(screen.queryByTestId('child-popup')).not.toBe(null);
      });

      it('should close child popover when clicking parent popover', async () => {
        const user = userEvent.setup();
        render(PopoverRootScenarios, { scenario: 'nested-click-parent-closes-child', mode });

        expect(screen.queryByTestId('parent-popup')).toBe(null);
        expect(screen.queryByTestId('child-popup')).toBe(null);

        const parentTrigger = screen.getByTestId('parent-trigger');
        await user.click(parentTrigger);
        await tick();

        const parentPopup = screen.getByTestId('parent-popup');

        expect(parentPopup).not.toBe(null);
        expect(screen.queryByTestId('child-popup')).toBe(null);

        const childTrigger = screen.getByTestId('child-trigger');
        await user.click(childTrigger);
        await tick();

        expect(parentPopup).not.toBe(null);
        expect(screen.getByTestId('child-popup')).not.toBe(null);

        await user.click(parentPopup);
        await tick();

        expect(screen.queryByTestId('parent-popup')).not.toBe(null);
        expect(screen.queryByTestId('child-popup')).toBe(null);
      });
    });
  });

  describe('preventUnmountOnClose()', () => {
    it('does not leak from a canceled close into a synchronous second close', async () => {
      const user = userEvent.setup();
      render(PopoverRootScenarios, { scenario: 'prevent-unmount-canceled-sync-close' });

      await waitFor(() => {
        expect(screen.queryByTestId('popup')).not.toBe(null);
      });

      await user.click(screen.getByRole('button', { name: 'Close popover' }));

      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
    });

    it('unmounts on a normal close after a prevented close and initially open remount', async () => {
      const user = userEvent.setup();
      render(PopoverRootScenarios, { scenario: 'prevent-unmount-remount-open' });

      const trigger = screen.getByRole('button', { name: 'Toggle' });

      await user.click(trigger);
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).not.toBe(null);
      });

      await user.click(trigger);
      await waitFor(() => {
        expect(trigger).not.toHaveAttribute('data-popup-open');
      });
      expect(screen.queryByTestId('popup')).not.toBe(null);

      await user.click(screen.getByRole('button', { name: 'Unmount root' }));
      expect(screen.queryByTestId('popup')).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Remount open' }));
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('data-popup-open');
      });
      expect(screen.queryByTestId('popup')).not.toBe(null);

      await user.click(screen.getByRole('button', { name: 'Toggle' }));
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });
    });

    it('applies async preventUnmountOnClose() while in the same open session and ignores it after reopen', async () => {
      let savedDetails: PopoverRootChangeEventDetails | undefined;
      let actions: PopoverRootActions | undefined;
      const onOpenChangeComplete = vi.fn();

      type V110ExposeApi = {
        setOpen?: (open: boolean) => void;
        getActions: () => PopoverRootActions | undefined;
      };

      render(PopoverRootV110Scenarios, {
        scenario: 'async-prevent-unmount',
        onOpenChange(nextOpen: boolean, details: PopoverRootChangeEventDetails) {
          if (!nextOpen) {
            savedDetails = details;
          }
        },
        onOpenChangeComplete,
        onExpose(api: V110ExposeApi) {
          actions = api.getActions();
        },
      });

      const popup = screen.getByTestId('popup');
      let resolveAnim: (() => void) | undefined;
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      Object.defineProperty(popup, 'getAnimations', {
        value: () => [{ finished: new Promise<void>((r) => (resolveAnim = r)) }],
        configurable: true,
      });

      actions?.close();
      await waitFor(() => {
        expect(resolveAnim).toBeDefined();
      });

      // Call preventUnmountOnClose asynchronously while still in the same close session
      await Promise.resolve();
      savedDetails?.preventUnmountOnClose();
      resolveAnim!();
      await tick();
      await Promise.resolve();

      expect(screen.queryByTestId('popup')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

      actions?.unmount();
      await tick();
      expect(screen.queryByTestId('popup')).toBe(null);
      expect(onOpenChangeComplete).toHaveBeenCalledWith(false);
    });
  });

  describe('multiple hover triggers after click (#6218)', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function hoverOpen(el: Element) {
      fireEvent.pointerEnter(el, { pointerType: 'mouse' });
      fireEvent.mouseEnter(el);
      fireEvent.mouseMove(el);
    }

    function leave(el: Element) {
      fireEvent.mouseLeave(el);
    }

    it('keeps a click-opened popup open when the pointer leaves its trigger', async () => {
      render(PopoverRootV110Scenarios, { scenario: 'multiple-triggers-hover-click' });
      const triggerA = screen.getByRole('button', { name: 'A' });

      fireEvent.pointerEnter(triggerA, { pointerType: 'mouse' });
      fireEvent.click(triggerA);
      await tick();
      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for A');

      leave(triggerA);
      vi.advanceTimersByTime(100);
      await tick();

      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for A');
    });

    it('closes on leave when hovering another trigger takes over a click-opened popup', async () => {
      render(PopoverRootV110Scenarios, { scenario: 'multiple-triggers-hover-click' });
      const triggerA = screen.getByRole('button', { name: 'A' });
      const triggerB = screen.getByRole('button', { name: 'B' });

      fireEvent.pointerEnter(triggerA, { pointerType: 'mouse' });
      fireEvent.click(triggerA);
      await tick();
      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for A');

      leave(triggerA);
      hoverOpen(triggerB);
      await tick();
      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for B');

      leave(triggerB);
      vi.advanceTimersByTime(100);
      await tick();

      expect(screen.queryByRole('dialog')).toBe(null);
    });

    it('does not move back to a clicked trigger when its pending hover delay elapses after another trigger takes over', async () => {
      const onOpenChange = vi.fn();
      render(PopoverRootV110Scenarios, {
        scenario: 'multiple-triggers-hover-click',
        delay: 300,
        onOpenChange,
      });
      const triggerA = screen.getByRole('button', { name: 'A' });
      const triggerB = screen.getByRole('button', { name: 'B' });

      hoverOpen(triggerA);
      vi.advanceTimersByTime(100);
      fireEvent.click(triggerA);
      await tick();
      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for A');

      leave(triggerA);
      hoverOpen(triggerB);
      await tick();
      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for B');
      onOpenChange.mockClear();

      vi.advanceTimersByTime(300);
      await tick();

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).toHaveTextContent('Details for B');
    });
  });

  describe('close requests & unmount lifecycle (#5896, #5898, #6111)', () => {
    it('reports the active trigger for an outside press close', async () => {
      const onOpenChange = vi.fn();
      const user = userEvent.setup();
      render(PopoverRootV110Scenarios, {
        scenario: 'outside-press-multiple-triggers',
        onOpenChange,
      });
      const triggerB = screen.getByRole('button', { name: 'Trigger B' });

      await user.click(triggerB);
      expect(screen.queryByText('Content')).not.toBe(null);
      fireEvent.click(screen.getByRole('button', { name: 'Outside' }));
      await waitFor(() => {
        expect(screen.queryByText('Content')).toBe(null);
      });

      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(onOpenChange.mock.calls[1][1].reason).toBe(REASONS.outsidePress);
      expect(onOpenChange.mock.calls[1][1].trigger).toBe(triggerB);
    });

    it('drops an imperative close of a closed popover and cancels a pending hover open', async () => {
      vi.useFakeTimers();
      try {
        const onOpenChange = vi.fn();
        let actions: PopoverRootActions | undefined;
        render(PopoverRootV110Scenarios, {
          scenario: 'closed-imperative-close',
          onOpenChange,
          onExpose(api: { getActions: () => PopoverRootActions | undefined }) {
            actions = api.getActions();
          },
        });

        const trigger = screen.getByRole('button', { name: 'Trigger' });
        fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
        fireEvent.mouseEnter(trigger);
        fireEvent.mouseMove(trigger);
        vi.advanceTimersByTime(100);

        actions?.close();
        vi.advanceTimersByTime(200);
        await tick();

        expect(onOpenChange).not.toHaveBeenCalled();
        expect(screen.queryByText('Content')).toBe(null);
      } finally {
        vi.useRealTimers();
      }
    });

    it('clears the active trigger when unmount is called right after a controlled close', async () => {
      const user = userEvent.setup();
      let setOpenExternal!: (open: boolean) => void;
      render(PopoverRootV110Scenarios, {
        scenario: 'controlled-unmount-after-close',
        onExpose(api: { setOpen?: (open: boolean) => void }) {
          setOpenExternal = api.setOpen!;
        },
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      await user.click(trigger1);
      await waitFor(() => {
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');
      });

      setOpenExternal(false);
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).toBe(null);
      });

      setOpenExternal(true);
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).not.toBe(null);
      });

      expect(trigger1).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps the trigger that reopens a controlled popup during its exit animation', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      const user = userEvent.setup();
      let setOpenExternal!: (open: boolean) => void;
      let finishExit!: () => void;

      render(PopoverRootV110Scenarios, {
        scenario: 'controlled-reopen-during-exit',
        onExpose(api: { setOpen?: (open: boolean) => void }) {
          setOpenExternal = api.setOpen!;
        },
      });

      const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
      const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
      await user.click(trigger1);
      setOpenExternal(true);
      await waitFor(() => {
        expect(trigger1).toHaveAttribute('aria-expanded', 'true');
      });

      Object.defineProperty(screen.getByTestId('popup'), 'getAnimations', {
        value: () => [{ finished: new Promise<void>((resolve) => (finishExit = resolve)) }],
        configurable: true,
      });

      setOpenExternal(false);
      await tick();
      expect(screen.queryByTestId('popup')).toHaveAttribute('data-ending-style');

      // Reopen via trigger2 while exit is running; exit finishes before controlled open commits
      await user.click(trigger2);
      finishExit();
      await tick();
      await Promise.resolve();

      setOpenExternal(true);
      await waitFor(() => {
        expect(screen.queryByTestId('popup')).not.toBe(null);
      });

      expect(trigger1).toHaveAttribute('aria-expanded', 'false');
      expect(trigger2).toHaveAttribute('aria-expanded', 'true');
    });

    it('completes closing once when a popup descendant calls unmount on a controlled close', async () => {
      const user = userEvent.setup();
      const onOpenChangeComplete = vi.fn();

      render(PopoverRootV110Scenarios, {
        scenario: 'controlled-child-unmount-on-close',
        onOpenChangeComplete,
      });
      expect(screen.queryByRole('dialog')).not.toBe(null);

      await user.click(screen.getByRole('button', { name: 'Close' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBe(null);
      });
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('completes closing once when a popup descendant calls unmount in the commit that applies a pending unmount', async () => {
      const onOpenChangeComplete = vi.fn();
      let actions: PopoverRootActions | undefined;

      render(PopoverRootV110Scenarios, {
        scenario: 'uncontrolled-child-pending-unmount',
        onOpenChangeComplete,
        onExpose(api: { getActions: () => PopoverRootActions | undefined }) {
          actions = api.getActions();
        },
      });

      actions?.close();
      actions?.unmount();
      await tick();

      expect(screen.queryByRole('dialog')).toBe(null);
      expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
    });

    it('drops unmount when a controlled close is declined', async () => {
      const onOpenChangeComplete = vi.fn();
      let actions: PopoverRootActions | undefined;

      render(PopoverRootV110Scenarios, {
        scenario: 'declined-controlled-close-unmount',
        onOpenChangeComplete,
        onExpose(api: { getActions: () => PopoverRootActions | undefined }) {
          actions = api.getActions();
        },
      });

      actions?.close();
      await tick();

      expect(screen.queryByRole('dialog')).not.toBe(null);
      expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
    });
  });

  describe('nested menu inside shared container (#6339)', () => {
    it.each([
      { name: 'Escape', closeKey: '{Escape}' },
      { name: 'choosing an item', closeKey: '{Enter}' },
    ])(
      'keeps the popover content tabbable after closing a nested menu with $name using a shared container',
      async ({ closeKey }) => {
        const user = userEvent.setup();
        render(PopoverRootV110Scenarios, { scenario: 'nested-menu-shared-container' });

        screen.getByRole('button', { name: 'Toggle' }).focus();
        await user.keyboard('{Enter}');
        await screen.findByTestId('popover-popup');

        const nestedTrigger = await screen.findByRole('button', { name: 'Open nested' });
        nestedTrigger.focus();
        await user.keyboard('{Enter}');

        const item = await screen.findByTestId('menu-item');
        await waitFor(() => {
          expect(item).toHaveFocus();
        });

        await user.keyboard(closeKey);

        await waitFor(() => {
          expect(screen.queryByTestId('menu-popup')).toBe(null);
        });
        await waitFor(() => {
          expect(nestedTrigger).toHaveFocus();
        });
        expect(nestedTrigger).not.toHaveAttribute('tabindex', '-1');

        await user.tab();
        expect(screen.getByTestId('focus-target')).toHaveFocus();
      },
    );
  });
});
