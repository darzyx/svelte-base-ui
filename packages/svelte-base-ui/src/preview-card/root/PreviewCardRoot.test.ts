import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { REASONS } from '../../internals/reasons.js';
import { describePopupConformance } from '../../test/popupConformanceTests.js';
import type { PreviewCardRootChangeEventDetails } from '../types.js';
import PreviewCardRootHost from './__fixtures__/PreviewCardRootHost.svelte';
import PreviewCardRootV110Host from './__fixtures__/PreviewCardRootV110Host.svelte';

const OPEN_DELAY = 600;
const CLOSE_DELAY = 300;

async function advanceClock(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
}

describe('<PreviewCard.Root />', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describePopupConformance({
    kind: 'preview-card',
    triggerMouseAction: 'hover',
  });

  describe.each([
    { name: 'contained triggers', variant: 'contained' as const },
    { name: 'detached triggers', variant: 'detached' as const },
    { name: 'multiple detached triggers', variant: 'multiple-detached' as const },
  ])('when using $name', ({ variant }) => {
    describe('uncontrolled open', () => {
      it('should open when the trigger is hovered', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant });

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
      });

      it('should close when the trigger is unhovered', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant });

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        await fireEvent.mouseLeave(trigger);
        await tick();

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('should open when the trigger is focused', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant });

        const trigger = screen.getByRole('link', { name: 'Link' });

        trigger.focus();

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
      });

      it('should close when the trigger is blurred', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant });

        const trigger = screen.getByRole('link', { name: 'Link' });

        trigger.focus();
        await advanceClock(OPEN_DELAY);

        trigger.blur();
        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
      });
    });

    describe('prop: onOpenChange', () => {
      it('should call onOpenChange when the open state changes', async () => {
        vi.useFakeTimers();
        const handleChange = vi.fn();
        render(PreviewCardRootHost, {
          scenario: 'controlled',
          variant,
          onControlledChange: (prevOpen: boolean) => handleChange(prevOpen),
        });

        expect(screen.queryByText('Content')).toBe(null);

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.mouseLeave(trigger);
        await tick();

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
        expect(handleChange.mock.calls.length).toBe(2);
        expect(handleChange.mock.calls[0]![0]).toBe(false);
        expect(handleChange.mock.calls[1]![0]).toBe(true);
      });

      it('does not close after hovering out of a popup opened externally', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { scenario: 'controlled-external-show', variant });

        await fireEvent.click(screen.getByRole('button', { name: 'Show' }));
        await tick();

        expect(screen.queryByText('Content')).not.toBe(null);

        const positioner = screen.getByTestId('positioner');

        await fireEvent.mouseEnter(positioner);
        await fireEvent.mouseLeave(positioner);
        await tick();

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByText('Content')).not.toBe(null);
      });

      it('closes after hovering out of a popup opened by its trigger', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { scenario: 'controlled', variant });

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.queryByText('Content')).not.toBe(null);

        const positioner = screen.getByTestId('positioner');

        await fireEvent.mouseEnter(positioner);
        await fireEvent.mouseLeave(positioner);
        await tick();

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('does not call onOpenChange again when the trigger is re-hovered while open', async () => {
        vi.useFakeTimers();
        const handleChange = vi.fn();
        render(PreviewCardRootHost, {
          scenario: 'controlled',
          variant,
          onControlledChange: (prevOpen: boolean) => handleChange(prevOpen),
        });

        expect(screen.queryByText('Content')).toBe(null);

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
        expect(handleChange).toHaveBeenCalledTimes(1);

        await fireEvent.mouseLeave(trigger);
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
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant, rootProps: { defaultOpen: true } });

        expect(screen.getByText('Content')).not.toBe(null);

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.mouseLeave(trigger);
        await tick();

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByText('Content')).toBe(null);
      });

      it('does not close after hovering out of a popup opened without trigger hover', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant, rootProps: { defaultOpen: true } });

        expect(screen.getByText('Content')).not.toBe(null);

        const positioner = screen.getByTestId('positioner');

        await fireEvent.mouseEnter(positioner);
        await fireEvent.mouseLeave(positioner);
        await tick();

        await advanceClock(CLOSE_DELAY);

        expect(screen.getByText('Content')).not.toBe(null);
      });
    });

    describe('prop: delay', () => {
      it('should open after delay with rest type by default', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant, triggerProps: { delay: 100 } });

        const trigger = screen.getByRole('link', { name: 'Link' });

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
        render(PreviewCardRootHost, { variant, triggerProps: { closeDelay: 100 } });

        const trigger = screen.getByRole('link', { name: 'Link' });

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

    describe('dismissal', () => {
      it('reopens on hover after Escape closes it', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { variant, triggerProps: { delay: 100 } });

        const trigger = screen.getByRole('link', { name: 'Link' });

        await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(100);

        expect(screen.getByText('Content')).not.toBe(null);

        await fireEvent.keyDown(document.body, { key: 'Escape' });
        await tick();

        expect(screen.queryByText('Content')).toBe(null);

        await fireEvent.mouseEnter(trigger);
        await fireEvent.mouseMove(trigger);

        await advanceClock(100);

        expect(screen.getByText('Content')).not.toBe(null);
      });
    });

    describe('imperative actions (close / unmount)', () => {
      it('unmounts the preview card when the `unmount` method is called', async () => {
        const user = userEvent.setup();
        let actions: { close: () => void; unmount: () => void } | undefined;

        render(PreviewCardRootHost, {
          variant,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
          rootProps: {
            onOpenChange: (_open: boolean, details: PreviewCardRootChangeEventDetails) => {
              details.preventUnmountOnClose();
            },
          },
          triggerProps: { delay: 0, closeDelay: 0 },
        });

        const trigger = screen.getByRole('link', { name: 'Link' });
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

      it('closes the preview card when the `close` method is called', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        let actions: { close: () => void; unmount: () => void } | undefined;

        render(PreviewCardRootHost, {
          variant,
          onActions: (a: { close: () => void; unmount: () => void }) => {
            actions = a;
          },
          rootProps: { onOpenChange },
          triggerProps: { delay: 0 },
        });

        const trigger = screen.getByRole('link', { name: 'Link' });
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
  });

  describe('nested preview card interactions', () => {
    it('keeps the parent preview card open when clicking nested trigger', async () => {
      render(PreviewCardRootHost, { scenario: 'nested-click-trigger' });

      expect(screen.queryByTestId('parent-popup')).not.toBe(null);

      const childTrigger = screen.getByRole('link', { name: 'Child' });

      await fireEvent.click(childTrigger);
      await tick();

      expect(screen.queryByTestId('parent-popup')).not.toBe(null);
    });

    it('keeps the parent preview card open when press starts in nested popup and ends outside', async () => {
      render(PreviewCardRootHost, { scenario: 'nested-press-inside-end-outside' });

      expect(screen.queryByTestId('parent-popup')).not.toBe(null);
      expect(screen.queryByTestId('child-popup')).not.toBe(null);

      const childPopup = screen.getByTestId('child-popup');
      const outside = screen.getByTestId('outside');

      await fireEvent.pointerDown(childPopup, { pointerType: 'mouse', button: 0 });
      await fireEvent.click(outside);

      await waitFor(() => {
        expect(screen.queryByTestId('parent-popup')).not.toBe(null);
      });
      expect(screen.queryByTestId('child-popup')).not.toBe(null);
    });

    it('keeps the parent preview card open when hovering nested trigger', async () => {
      render(PreviewCardRootHost, { scenario: 'nested-hover-trigger' });

      expect(screen.queryByTestId('parent-popup')).not.toBe(null);

      const childTrigger = screen.getByTestId('child-trigger');

      await fireEvent.pointerDown(childTrigger, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(childTrigger);
      await fireEvent.mouseMove(childTrigger);
      await tick();

      expect(screen.queryByTestId('parent-popup')).not.toBe(null);
    });

    describe('race condition between close timers and hover-open logic', () => {
      it('keeps the parent open and re-opens the child when re-entering after partial close', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { scenario: 'nested-partial-close' });

        const parentPopup = screen.getByTestId('parent-popup').parentElement!;
        const childTrigger = screen.getByTestId('child-trigger');

        await fireEvent.mouseEnter(childTrigger);
        await fireEvent.mouseMove(childTrigger);

        await advanceClock(OPEN_DELAY);

        let childPopup = screen.getByTestId('child-popup').parentElement!;

        await fireEvent.mouseLeave(childPopup);
        await fireEvent.mouseLeave(parentPopup);
        await fireEvent.mouseMove(document.body);

        await advanceClock(CLOSE_DELAY / 2);

        await fireEvent.mouseEnter(parentPopup);

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByTestId('parent-popup')).not.toBe(null);
        expect(screen.queryByTestId('child-popup')).toBe(null);

        await fireEvent.mouseEnter(childTrigger);
        await fireEvent.mouseMove(childTrigger);

        await advanceClock(OPEN_DELAY);

        expect(screen.queryByTestId('parent-popup')).not.toBe(null);
        childPopup = screen.getByTestId('child-popup').parentElement!;

        await fireEvent.mouseLeave(childTrigger, { relatedTarget: childPopup });
        await fireEvent.mouseLeave(parentPopup, { relatedTarget: childPopup });
        await fireEvent.mouseEnter(childPopup);

        await advanceClock(CLOSE_DELAY);

        expect(screen.queryByTestId('parent-popup')).not.toBe(null);
        expect(screen.queryByTestId('child-popup')).not.toBe(null);
      });
    });

    describe('synchronized closing', () => {
      it('parent popup closes as soon as the child popup closes', async () => {
        vi.useFakeTimers();
        render(PreviewCardRootHost, { scenario: 'nested-sync-close' });

        const parentTrigger = screen.getByTestId('parent-trigger');
        await fireEvent.mouseEnter(parentTrigger);
        await advanceClock(OPEN_DELAY);

        const parentPopup = screen.getByTestId('parent-popup').parentElement!;
        const childTrigger = screen.getByTestId('child-trigger');

        await fireEvent.mouseLeave(parentTrigger, { relatedTarget: parentPopup });
        await fireEvent.mouseEnter(parentPopup);
        await fireEvent.mouseEnter(childTrigger);
        await advanceClock(OPEN_DELAY);

        const childPopup = screen.getByTestId('child-popup').parentElement!;

        await fireEvent.mouseLeave(childTrigger, { relatedTarget: childPopup });
        await fireEvent.mouseLeave(parentPopup, { relatedTarget: childPopup });
        await fireEvent.mouseEnter(childPopup);
        await fireEvent.mouseLeave(childPopup);
        await fireEvent.mouseMove(document.body);

        await advanceClock(CLOSE_DELAY + 10);

        expect(screen.queryByTestId('child-popup')).toBe(null);
        expect(screen.queryByTestId('parent-popup')).toBe(null);
      });
    });
  });

  describe('close requests (#6111)', () => {
    it('reports the active trigger for an Escape close', async () => {
      const onOpenChange = vi.fn();
      const user = userEvent.setup();
      render(PreviewCardRootV110Host, {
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
      expect(onOpenChange.mock.calls[0][1].trigger).toBe(screen.getByText('Trigger'));
    });

    it('drops a hover leave before the open delay ends and cancels the pending open', async () => {
      vi.useFakeTimers();
      const onOpenChange = vi.fn();
      render(PreviewCardRootV110Host, {
        scenario: 'leave-before-open-delay',
        onOpenChange,
      });

      const trigger = screen.getByText('Trigger');
      await fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
      await fireEvent.mouseEnter(trigger);
      await fireEvent.mouseMove(trigger);
      await fireEvent.mouseLeave(trigger);
      await advanceClock(300);

      expect(screen.queryByText('Content')).toBe(null);
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });
});
