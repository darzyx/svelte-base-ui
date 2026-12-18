import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { REASONS } from '../../internals/reasons.js';
import { describePopupConformance } from '../../test/popupConformanceTests.js';
import type { TooltipRootChangeEventDetails } from '../types.js';
import TooltipRootHost from './__fixtures__/TooltipRootHost.svelte';
import TooltipRootV110Host from './__fixtures__/TooltipRootV110Host.svelte';
import TooltipNestedHost from './__fixtures__/TooltipNestedHost.svelte';

const OPEN_DELAY = 600;

async function advanceClock(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
}

describe('<Tooltip.Root />', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.click();
  });

  describePopupConformance({
    kind: 'tooltip',
    triggerMouseAction: 'hover',
  });

  describe('trigger unmount during the open delay', () => {
    it('does not open once the hovered trigger has unmounted', async () => {
      vi.useFakeTimers();
      const { rerender } = render(TooltipRootHost, { showTrigger: true });

      const trigger = screen.getByRole('button', { name: 'Toggle' });

      await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);

      await advanceClock(1);

      await rerender({ showTrigger: false });

      await advanceClock(OPEN_DELAY);

      expect(screen.queryByText('Content')).toBe(null);
    });
  });

  describe.each([
    { name: 'contained triggers', variant: 'contained' as const },
    { name: 'detached triggers', variant: 'detached' as const },
    { name: 'multiple detached triggers', variant: 'multiple-detached' as const },
  ])('when using $name', ({ variant }) => {
    describe('uncontrolled open', () => {
      it('should open when the trigger is hovered', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
      });

      it('does not open when a touch pointer hovers the trigger', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'touch' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should close when the trigger is unhovered', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        await fireEvent.mouseLeave(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should close when the trigger is blurred', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        trigger.focus();
        await advanceClock(OPEN_DELAY);

        trigger.blur();
        await advanceClock(OPEN_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
      });
    });

    describe('controlled open', () => {
      it('should call onOpenChange when the open state changes', async () => {
        vi.useFakeTimers();
        const handleChange = vi.fn();
        render(TooltipRootHost, {
          scenario: 'controlled',
          variant,
          onControlledChange: (prevOpen: boolean) => handleChange(prevOpen),
        });

        expect(screen.queryByText('Content')).toBe(null);

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.mouseLeave(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
        expect(handleChange.mock.calls.length).toBe(2);
        expect(handleChange.mock.calls[0]![0]).toBe(false);
        expect(handleChange.mock.calls[1]![0]).toBe(true);
      });

      it('does not call onOpenChange again when the trigger is re-hovered while open', async () => {
        vi.useFakeTimers();
        const handleChange = vi.fn();
        render(TooltipRootHost, {
          scenario: 'controlled',
          variant,
          onControlledChange: (prevOpen: boolean) => handleChange(prevOpen),
        });

        expect(screen.queryByText('Content')).toBe(null);

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
        expect(handleChange).toHaveBeenCalledTimes(1);

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
        expect(handleChange).toHaveBeenCalledTimes(1);
        expect(handleChange).toHaveBeenNthCalledWith(1, false);
      });
    });

    describe('prop: defaultOpen', () => {
      it('closes when the trigger is unhovered after opening by default', async () => {
        render(TooltipRootHost, { variant, rootProps: { defaultOpen: true } });

        expect(screen.getByText('Content')).not.toBe(null);

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.mouseLeave(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });
    });

    describe('prop: delay', () => {
      it('should open after rest delay', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant, triggerProps: { delay: 100 } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);

        await advanceClock(100);

        expect(screen.getByText('Content')).not.toBe(null);
      });
    });

    describe('prop: closeDelay', () => {
      it('should close after delay', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant, triggerProps: { closeDelay: 100 } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.mouseLeave(trigger);
        await tick();

        expect(screen.getByText('Content')).not.toBe(null);

        await advanceClock(100);

        expect(screen.queryByText('Content')).toBe(null);
      });
    });

    describe('preventUnmountOnClose()', () => {
      it('does not prevent unmounting on later closes', async () => {
        const user = userEvent.setup();
        let preventNextClose = true;
        render(TooltipRootHost, {
          variant,
          rootProps: {
            onOpenChange: (open: boolean, details: TooltipRootChangeEventDetails) => {
              if (!open && preventNextClose) {
                preventNextClose = false;
                details.preventUnmountOnClose();
              }
            },
          },
          triggerProps: { delay: 0, closeDelay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.hover(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).not.toBe(null);
        });

        await user.unhover(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).not.toBe(null);
        });

        await user.hover(trigger);

        await waitFor(() => {
          expect(trigger).toHaveAttribute('data-popup-open');
        });

        await user.unhover(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).toBe(null);
        });
      });
    });

    describe('imperative actions (close / unmount)', () => {
      it('unmounts the tooltip when the `unmount` method is called', async () => {
        const user = userEvent.setup();
        let actions: { close: () => void; unmount: () => void } | undefined;

        render(TooltipRootHost, {
          variant,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
          rootProps: {
            onOpenChange: (_open: boolean, details: TooltipRootChangeEventDetails) => {
              details.preventUnmountOnClose();
            },
          },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.hover(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).not.toBe(null);
        });

        await user.unhover(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).not.toBe(null);
        });

        actions?.unmount();
        await tick();

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).toBe(null);
        });
      });

      it('closes the tooltip when the `close` method is called', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        let actions: { close: () => void; unmount: () => void } | undefined;

        render(TooltipRootHost, {
          variant,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
          rootProps: { onOpenChange },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });
        await user.hover(trigger);

        await waitFor(() => {
          expect(screen.queryByTestId('popup')).not.toBe(null);
        });

        actions?.close();
        await tick();

        await waitFor(() => {
          expect(screen.queryByTestId('positioner')).toBe(null);
        });

        expect(trigger).not.toHaveAttribute('data-popup-open');
        expect(onOpenChange).toHaveBeenLastCalledWith(
          false,
          expect.objectContaining({ reason: REASONS.imperativeAction }),
        );
      });
    });

    describe('prop: disabled', () => {
      it('should not open when disabled', async () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { disabled: true },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);

        trigger.focus();
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should not open on focus when the trigger is disabled', async () => {
        render(TooltipRootHost, {
          variant,
          triggerProps: { disabled: true, delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        trigger.focus();
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should close if open when becoming disabled', async () => {
        render(TooltipRootHost, {
          scenario: 'toggle-disabled',
          variant,
          triggerProps: { delay: 0 },
        });

        expect(screen.queryByText('Content')).not.toBe(null);

        const disabledButton = screen.getByTestId('disabled');
        await fireEvent.click(disabledButton);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('does not throw error when combined with defaultOpen', () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { defaultOpen: true, disabled: true },
        });

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('marks the trigger as disabled when the root is disabled', () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { disabled: true },
        });

        expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute(
          'data-trigger-disabled',
        );
      });

      it('keeps the tooltip disabled when the root is disabled and the trigger opts back in', async () => {
        const onOpenChange = vi.fn();
        render(TooltipRootHost, {
          variant,
          rootProps: { disabled: true, onOpenChange },
          triggerProps: { disabled: false, delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        expect(trigger).toHaveAttribute('data-trigger-disabled');

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
        expect(onOpenChange).not.toHaveBeenCalled();
      });
    });

    describe('prop: disableHoverablePopup', () => {
      it('applies pointer-events: none to the positioner when `disableHoverablePopup = true`', async () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { disableHoverablePopup: true },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.getByTestId('positioner').style.pointerEvents).toBe('none');
      });

      it('does not apply pointer-events: none to the positioner when `disableHoverablePopup = false`', async () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { disableHoverablePopup: false },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.getByTestId('positioner').style.pointerEvents).toBe('');
      });
    });

    describe('prop: trackCursorAxis', () => {
      it('makes the positioner inert when tracking both axes', async () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { trackCursorAxis: 'both' },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.getByTestId('positioner').style.pointerEvents).toBe('none');
      });

      it('keeps the positioner hoverable when tracking a single axis', async () => {
        render(TooltipRootHost, {
          variant,
          rootProps: { trackCursorAxis: 'x' },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await tick();

        expect(screen.getByTestId('positioner').style.pointerEvents).toBe('');
      });
    });

    describe('BaseUIChangeEventDetails', () => {
      it('allowPropagation() prevents stopPropagation on Escape while still closing', async () => {
        const stopPropagationSpy = vi.spyOn(Event.prototype, 'stopPropagation');

        try {
          render(TooltipRootHost, {
            variant,
            rootProps: {
              defaultOpen: true,
              onOpenChange: (nextOpen: boolean, eventDetails: TooltipRootChangeEventDetails) => {
                if (!nextOpen && eventDetails.reason === REASONS.escapeKey) {
                  eventDetails.allowPropagation();
                }
              },
            },
            triggerProps: { delay: 0 },
          });

          expect(screen.getByText('Content')).not.toBe(null);

          await fireEvent.keyDown(document.body, { key: 'Escape' });

          await waitFor(() => {
            expect(screen.queryByText('Content')).toBe(null);
          });

          expect(stopPropagationSpy).toHaveBeenCalledTimes(0);
        } finally {
          stopPropagationSpy.mockRestore();
        }
      });
    });

    describe('dismissal', () => {
      it('should close when Escape is pressed', async () => {
        vi.useFakeTimers();
        const onOpenChange = vi.fn();
        render(TooltipRootHost, {
          variant,
          rootProps: { defaultOpen: true, onOpenChange },
          triggerProps: { delay: 0 },
        });

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.keyDown(document.body, { key: 'Escape' });
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
        expect(onOpenChange).toHaveBeenCalledWith(
          false,
          expect.objectContaining({ reason: REASONS.escapeKey }),
        );
      });

      it('should not open when the trigger was clicked before delay duration', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY / 2);

        await fireEvent.click(trigger);

        await advanceClock(OPEN_DELAY / 2);

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should not open when the trigger receives pointerdown before delay duration', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY / 2);

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });

        await advanceClock(OPEN_DELAY / 2);

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should open when the trigger was clicked before delay duration and closeOnClick is false', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant, triggerProps: { closeOnClick: false } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY / 2);

        await fireEvent.click(trigger);

        await advanceClock(OPEN_DELAY / 2);

        expect(screen.getByText('Content')).not.toBe(null);
      });

      it('should close when the trigger is clicked after delay duration', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.click(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should not close when the trigger is clicked after delay duration and closeOnClick is false', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant, triggerProps: { closeOnClick: false } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.click(trigger);
        await tick();

        expect(screen.getByText('Content')).not.toBe(null);
      });

      it('reopens on hover after the trigger is clicked closed', async () => {
        vi.useFakeTimers();
        render(TooltipRootHost, { variant, triggerProps: { delay: 100 } });

        const trigger = screen.getByRole('button', { name: 'Toggle' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(100);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.click(trigger);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(100);

        expect(screen.getByText('Content')).not.toBe(null);
      });
    });
  });

  describe('preventUnmountOnClose()', () => {
    it('unmounts on a normal close after a prevented close and initially open remount', async () => {
      const user = userEvent.setup();
      render(TooltipRootHost, { scenario: 'prevent-unmount-remount' });

      const trigger = screen.getByRole('button', { name: 'Toggle' });

      await user.click(screen.getByRole('button', { name: 'Open tooltip' }));
      await waitFor(() => {
        expect(screen.queryByTestId('positioner')).not.toBe(null);
      });

      await user.click(screen.getByRole('button', { name: 'Close tooltip' }));
      await waitFor(() => {
        expect(trigger).not.toHaveAttribute('data-popup-open');
      });
      expect(screen.queryByTestId('positioner')).not.toBe(null);

      await user.click(screen.getByRole('button', { name: 'Unmount root' }));
      expect(screen.queryByTestId('positioner')).toBe(null);

      await user.click(screen.getByRole('button', { name: 'Remount open' }));
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('data-popup-open');
      });
      expect(screen.queryByTestId('positioner')).not.toBe(null);

      await user.click(screen.getByRole('button', { name: 'Close tooltip' }));
      await waitFor(() => {
        expect(screen.queryByTestId('positioner')).toBe(null);
      });
    });
  });

  it('keeps the tooltip open when moving across spaced triggers without a closeDelay', async () => {
    const user = userEvent.setup();
    render(TooltipRootHost, { scenario: 'spaced-triggers' });

    const [trigger1, trigger2, trigger3] = screen.getAllByRole('button');

    await user.hover(trigger1!);
    await waitFor(() => {
      expect(screen.getByTestId('popup')).toBeVisible();
    });

    await user.unhover(trigger1!);
    await user.hover(trigger2!);
    await waitFor(() => {
      expect(screen.getByTestId('popup')).toBeVisible();
    });

    await fireEvent.mouseLeave(trigger2!, {
      relatedTarget: document.body,
      clientX: 120,
      clientY: 0,
    });
    await user.hover(trigger3!);

    await waitFor(() => {
      expect(screen.getByTestId('popup')).toBeVisible();
    });

    await fireEvent.mouseMove(document.body, { clientX: 300, clientY: 0 });

    await waitFor(() => {
      expect(screen.getByTestId('popup')).toBeVisible();
    });
  });

  describe('close requests (#6111)', () => {
    it('closes a tooltip that is still open when another tooltip in the group opens', async () => {
      const handleFirstOpenChange = vi.fn();
      const user = userEvent.setup();
      render(TooltipRootV110Host, {
        scenario: 'sibling-close-delay',
        onOpenChange: handleFirstOpenChange,
      });

      await user.hover(screen.getByRole('button', { name: 'First' }));
      await screen.findByText('First tooltip');
      // The close delay keeps the first tooltip open after the pointer leaves.
      await user.unhover(screen.getByRole('button', { name: 'First' }));
      expect(screen.queryByText('First tooltip')).not.toBe(null);

      await user.hover(screen.getByRole('button', { name: 'Second' }));
      await screen.findByText('Second tooltip');

      await waitFor(() => {
        expect(screen.queryByText('First tooltip')).toBe(null);
      });
      expect(handleFirstOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: REASONS.none }),
      );
    });

    it('reports the active trigger for an Escape close', async () => {
      const onOpenChange = vi.fn();
      const user = userEvent.setup();
      render(TooltipRootV110Host, {
        scenario: 'escape-active-trigger',
        onOpenChange,
      });

      expect(screen.queryByText('Content')).not.toBe(null);

      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByText('Content')).toBe(null);
      });

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange.mock.calls[0][1].reason).toBe(REASONS.escapeKey);
      expect(onOpenChange.mock.calls[0][1].trigger).toBe(
        screen.getByRole('button', { name: 'Trigger' }),
      );
    });

    it('drops a hover leave before the open delay ends and cancels the pending open', async () => {
      vi.useFakeTimers();
      try {
        const onOpenChange = vi.fn();
        render(TooltipRootV110Host, {
          scenario: 'leave-before-open-delay',
          onOpenChange,
        });

        const trigger = screen.getByRole('button', { name: 'Trigger' });
        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);
        await fireEvent.mouseLeave(trigger);
        await vi.advanceTimersByTimeAsync(300);
        await tick();

        expect(screen.queryByText('Content')).toBe(null);
        expect(onOpenChange).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});

describe('nested tooltips', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should not open the outer tooltip when hovering over a nested tooltip trigger', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'basic' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerDown(innerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(innerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 10, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('inner-popup')).not.toBe(null);
    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should not open the outer tooltip when moving between sibling nested triggers', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'siblings' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerATrigger = screen.getByTestId('inner-a-trigger');
    const innerBTrigger = screen.getByTestId('inner-b-trigger');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerATrigger, { pointerType: 'mouse', clientX: 30, clientY: 10 });
    await fireEvent.mouseEnter(innerATrigger);
    await fireEvent.mouseOver(innerATrigger);
    await fireEvent.mouseMove(innerATrigger, { clientX: 30, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('inner-a-popup')).not.toBe(null);
    expect(screen.queryByTestId('inner-b-popup')).toBe(null);
    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOut(innerATrigger, { relatedTarget: innerBTrigger });
    await fireEvent.mouseLeave(innerATrigger, { relatedTarget: innerBTrigger });
    await fireEvent.pointerEnter(innerBTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerBTrigger);
    await fireEvent.mouseOver(innerBTrigger);
    await fireEvent.mouseMove(innerBTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.queryByTestId('inner-a-popup')).toBe(null);
    expect(screen.getByTestId('inner-b-popup')).not.toBe(null);
    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should not open ancestor tooltips when hovering over a third-level nested trigger', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'third-level' });

    const grandparentTrigger = screen.getByTestId('grandparent-trigger');
    const parentTrigger = screen.getByTestId('parent-trigger');
    const childTrigger = screen.getByTestId('child-trigger');

    await fireEvent.pointerEnter(grandparentTrigger, {
      pointerType: 'mouse',
      clientX: 10,
      clientY: 10,
    });
    await fireEvent.mouseEnter(grandparentTrigger);
    await fireEvent.pointerEnter(parentTrigger, { pointerType: 'mouse', clientX: 30, clientY: 10 });
    await fireEvent.mouseEnter(parentTrigger);
    await fireEvent.pointerEnter(childTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(childTrigger);
    await fireEvent.mouseOver(childTrigger);
    await fireEvent.mouseMove(childTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('child-popup')).not.toBe(null);
    expect(screen.queryByTestId('parent-popup')).toBe(null);
    expect(screen.queryByTestId('grandparent-popup')).toBe(null);
  });

  it('should open the outer tooltip when moving from a nested trigger to the parent area with zero delay', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'zero-delay' });

    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerDown(innerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(innerTrigger, { clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);
    await tick();

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
  });

  it('should not open a disabled outer tooltip when moving from a nested trigger to the parent area with zero delay', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'disabled-outer-zero-delay' });

    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerDown(innerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(innerTrigger, { clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should reopen the delayed outer tooltip when moving from a nested trigger to the parent area', async () => {
    vi.useFakeTimers();
    const delay = 100;
    render(TooltipNestedHost, { scenario: 'provider-reopen', delay });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(delay);

    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);

    await advanceClock(delay);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
  });

  it('should not re-announce an open outer tooltip when the pending reopen fires', async () => {
    vi.useFakeTimers();
    const delay = 100;
    const onOpenChange = vi.fn();
    render(TooltipNestedHost, { scenario: 'provider-reopen-controlled', delay, onOpenChange });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);

    await fireEvent.click(screen.getByTestId('open-outer'));
    await tick();

    expect(screen.getByTestId('outer-popup')).not.toBe(null);

    await advanceClock(delay);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('should support nested triggers inside a detached parent trigger', async () => {
    vi.useFakeTimers();
    const delay = 100;
    render(TooltipNestedHost, { scenario: 'detached-parent', delay });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const outerArea = screen.getByTestId('outer-area');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(delay);

    expect(screen.getByTestId('inner-popup')).not.toBe(null);
    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);

    await advanceClock(delay);

    expect(screen.getByTestId('outer-popup')).toHaveTextContent('Row tooltip');
  });

  it('should not reopen the outer tooltip when rapidly moving back to a nested trigger', async () => {
    vi.useFakeTimers();
    const delay = 100;
    render(TooltipNestedHost, { scenario: 'delayed-outer', delay });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(delay);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);

    await advanceClock(delay / 2);

    await fireEvent.mouseOut(outerArea, { relatedTarget: innerTrigger });
    await fireEvent.mouseOver(innerTrigger);

    await advanceClock(delay / 2);

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should not reopen the outer tooltip when hovering the nested tooltip popup', async () => {
    vi.useFakeTimers();
    const delay = 100;
    render(TooltipNestedHost, { scenario: 'delayed-outer-inner-zero', delay });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(delay);

    const innerPopup = screen.getByTestId('inner-popup');
    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOver(innerPopup);

    await advanceClock(delay);

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should cancel the pending parent reopen when the pointer leaves the parent trigger', async () => {
    vi.useFakeTimers();
    const delay = 100;
    render(TooltipNestedHost, { scenario: 'delayed-outer', delay });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(delay);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);

    await advanceClock(delay / 2);

    await fireEvent.mouseLeave(outerTrigger, { relatedTarget: document.body });

    await advanceClock(delay);

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should not open the outer tooltip when the pointer moves onto a nested trigger before the delay expires', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'basic' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });

    await advanceClock(OPEN_DELAY / 2);

    await fireEvent.pointerEnter(innerTrigger, { clientX: 50, clientY: 10 });
    await fireEvent.pointerMove(innerTrigger, { clientX: 50, clientY: 10 });
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should restart the parent delay when moving from a nested trigger to the parent area', async () => {
    vi.useFakeTimers();
    const delay = 100;
    render(TooltipNestedHost, { scenario: 'delayed-outer-long-inner', delay });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const outerArea = screen.getByTestId('outer-area');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });

    await advanceClock(delay / 2);

    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);

    await advanceClock(delay / 2);

    expect(screen.queryByTestId('outer-popup')).toBe(null);

    await advanceClock(delay / 2);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
  });

  it('should close the outer tooltip when the pointer moves from outer area onto a nested trigger', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'basic' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);

    await fireEvent.pointerEnter(innerTrigger, { clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should keep a focus-opened outer tooltip open when hovering over a nested trigger', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'focus-outer', openDelay: OPEN_DELAY });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    outerTrigger.focus();
    await tick();

    expect(screen.getByTestId('outer-popup')).not.toBe(null);

    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
  });

  it('should keep a controlled-open outer tooltip open when hovering over a nested trigger', async () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    render(TooltipNestedHost, {
      scenario: 'controlled-outer',
      openDelay: OPEN_DELAY,
      onOpenChange,
    });

    const innerTrigger = screen.getByTestId('inner-trigger');

    expect(screen.getByTestId('outer-popup')).not.toBe(null);

    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('should not open the outer tooltip when focusing a nested tooltip trigger', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'focus-inner-provider-zero' });

    const innerTrigger = screen.getByTestId('inner-trigger');

    innerTrigger.focus();
    await tick();

    expect(screen.getByTestId('inner-popup')).not.toBe(null);
    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should close a focus-opened inner tooltip when the inner trigger loses focus', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'focus-inner-blur-sibling' });

    const innerTrigger = screen.getByTestId('inner-trigger');
    const after = screen.getByTestId('after');

    innerTrigger.focus();
    await tick();

    expect(screen.getByTestId('inner-popup')).not.toBe(null);

    after.focus();
    await advanceClock(OPEN_DELAY);

    expect(screen.queryByTestId('inner-popup')).toBe(null);
  });

  it('should allow the parent tooltip to open when a nested trigger is disabled', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'disabled-inner' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
    expect(screen.queryByTestId('inner-popup')).toBe(null);
  });

  it('should not open the outer tooltip when hovering over a nested trigger inside a shadow root', async () => {
    vi.useFakeTimers();
    const host = document.body.appendChild(document.createElement('div'));
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    shadowRoot.appendChild(container);

    try {
      render(TooltipNestedHost, { props: { scenario: 'shadow-root' }, target: container });

      const outerTrigger = shadowRoot.querySelector('[data-testid="outer-trigger"]') as HTMLElement;
      const innerTrigger = shadowRoot.querySelector('[data-testid="inner-trigger"]') as HTMLElement;
      const innerShadowRoot = innerTrigger.attachShadow({ mode: 'open' });
      const innerShadowTarget = document.createElement('span');
      innerShadowTarget.textContent = 'Inner shadow target';
      innerShadowRoot.appendChild(innerShadowTarget);

      await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
      await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
      await fireEvent.mouseEnter(outerTrigger);
      await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });

      await fireEvent.pointerEnter(innerTrigger, { clientX: 50, clientY: 10 });
      await fireEvent.mouseEnter(innerTrigger);
      innerShadowTarget.dispatchEvent(
        new MouseEvent('mouseover', {
          bubbles: true,
          composed: true,
          clientX: 50,
          clientY: 10,
        }),
      );
      await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });

      await advanceClock(OPEN_DELAY);

      expect(screen.queryByTestId('outer-popup')).toBe(null);
    } finally {
      host.remove();
    }
  });

  it('falls back to the event target when the composed path is empty', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'empty-composed-path' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger);

    const mouseOverEvent = new MouseEvent('mouseover', { bubbles: true, composed: true });
    let composedPathCalls = 0;
    Object.defineProperty(mouseOverEvent, 'composedPath', {
      // Svelte 5's delegated event dispatcher calls composedPath() once to locate
      // the listener on outerTrigger; return [] inside the handler so getTargetElement()
      // exercises its empty-composedPath fallback to event.target.
      value: () => (++composedPathCalls === 1 ? [innerTrigger, outerTrigger] : []),
    });
    innerTrigger.dispatchEvent(mouseOverEvent);

    await advanceClock(OPEN_DELAY);

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should open the outer tooltip when hovering over the non-nested area', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'basic' });

    const outerTrigger = screen.getByTestId('outer-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
    expect(screen.queryByTestId('inner-popup')).toBe(null);
  });

  it('should not reopen the outer tooltip via the local reopen path for touch pointers', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'zero-delay' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'touch', clientX: 10, clientY: 10 });
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'touch', clientX: 50, clientY: 10 });
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should allow mouse hover after leaving a touch interaction', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'zero-delay' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'touch', clientX: 10, clientY: 10 });
    await fireEvent.mouseLeave(outerTrigger, { relatedTarget: document.body });

    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);
    await tick();

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
  });

  it('should not open the outer tooltip when moving from the outer popup to a nested trigger', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'delayed-outer-long-inner', delay: OPEN_DELAY });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    const outerPopup = screen.getByTestId('outer-popup');
    expect(outerPopup).not.toBe(null);

    await fireEvent.pointerEnter(outerPopup, { pointerType: 'mouse', clientX: 200, clientY: 200 });
    await fireEvent.mouseOver(outerPopup);
    await tick();

    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should suppress the safePolygon-driven open while a nested trigger is hovered', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'delayed-outer-long-inner', delay: OPEN_DELAY });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');

    await fireEvent.pointerDown(outerTrigger, { pointerType: 'mouse' });
    await fireEvent.pointerEnter(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.mouseMove(outerTrigger, { clientX: 10, clientY: 10 });
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await fireEvent.mouseMove(innerTrigger, { clientX: 50, clientY: 10 });
    await fireEvent.mouseMove(innerTrigger, { clientX: 51, clientY: 10 });

    await advanceClock(OPEN_DELAY);

    expect(screen.queryByTestId('outer-popup')).toBe(null);
  });

  it('should support nested triggers with a Provider delay={0}', async () => {
    vi.useFakeTimers();
    render(TooltipNestedHost, { scenario: 'provider-delay-zero' });

    const outerTrigger = screen.getByTestId('outer-trigger');
    const innerTrigger = screen.getByTestId('inner-trigger');
    const outerArea = screen.getByTestId('outer-area');

    await fireEvent.pointerEnter(outerTrigger, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    await fireEvent.mouseEnter(outerTrigger);
    await fireEvent.pointerEnter(innerTrigger, { pointerType: 'mouse', clientX: 50, clientY: 10 });
    await fireEvent.mouseEnter(innerTrigger);
    await fireEvent.mouseOver(innerTrigger);
    await tick();

    expect(screen.queryByTestId('outer-popup')).toBe(null);
    expect(screen.getByTestId('inner-popup')).not.toBe(null);

    await fireEvent.mouseOut(innerTrigger, { relatedTarget: outerArea });
    await fireEvent.mouseOver(outerArea);
    await tick();

    expect(screen.getByTestId('outer-popup')).not.toBe(null);
  });
});
