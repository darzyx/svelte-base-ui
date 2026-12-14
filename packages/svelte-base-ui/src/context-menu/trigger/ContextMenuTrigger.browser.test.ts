import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import ContextMenuTriggerHost from '../__fixtures__/ContextMenuTriggerHost.svelte';

function makeTouch(target: Element, clientX: number, clientY: number, identifier = 0) {
  if (typeof Touch === 'function') {
    try {
      return new Touch({ identifier, target, clientX, clientY });
    } catch {
      // Fallback for engines where Touch constructor is non-constructible
    }
  }
  return { identifier, target, clientX, clientY } as unknown as Touch;
}

function dispatchTouch(
  target: Element,
  type: 'touchstart' | 'touchmove' | 'touchend',
  touches: Touch[] = [],
) {
  let event: Event;
  if (
    typeof TouchEvent === 'function' &&
    (touches.length === 0 || (typeof Touch === 'function' && touches[0] instanceof Touch))
  ) {
    try {
      event = new TouchEvent(type, { bubbles: true, cancelable: true, touches });
    } catch {
      event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'touches', { value: touches });
    }
  } else {
    event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'touches', { value: touches });
  }
  target.dispatchEvent(event);
}

describe('<ContextMenu.Trigger /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  describe('long press', () => {
    it('should open menu on long press on touchscreen devices', async () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'basic' } });

      const trigger = screen.getByTestId('trigger');
      dispatchTouch(trigger, 'touchstart', [makeTouch(trigger, 100, 100)]);

      vi.advanceTimersByTime(500);
      await tick();

      expect(screen.queryByRole('menu')).not.toBe(null);
    });

    it('should cancel long press when touch moves beyond threshold', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'basic', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      dispatchTouch(trigger, 'touchstart', [makeTouch(trigger, 100, 100)]);
      dispatchTouch(trigger, 'touchmove', [makeTouch(trigger, 120, 100)]);

      vi.advanceTimersByTime(500);
      await tick();

      expect(screen.queryByRole('menu')).toBe(null);
      expect(onOpenChange.mock.calls.length).toBe(0);
    });

    it('keeps a pending long press when touch movement stays within the threshold', async () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'basic' } });

      const trigger = screen.getByTestId('trigger');
      dispatchTouch(trigger, 'touchstart', [makeTouch(trigger, 100, 100)]);
      dispatchTouch(trigger, 'touchmove', [makeTouch(trigger, 105, 105)]);

      vi.advanceTimersByTime(500);
      await tick();

      expect(screen.queryByRole('menu')).not.toBe(null);
    });

    it('cancels a pending long press when the touch ends', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'basic', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      dispatchTouch(trigger, 'touchstart', [makeTouch(trigger, 100, 100)]);
      dispatchTouch(trigger, 'touchend', []);
      vi.advanceTimersByTime(500);
      await tick();

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('menu')).toBe(null);
    });

    it('cancels a pending long press when the gesture becomes multi-touch', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'basic', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      const firstTouch = makeTouch(trigger, 100, 100, 0);
      const touches = [firstTouch, makeTouch(trigger, 120, 100, 1)];

      dispatchTouch(trigger, 'touchstart', [firstTouch]);
      dispatchTouch(trigger, 'touchmove', touches);
      dispatchTouch(trigger, 'touchmove', [firstTouch]);
      vi.advanceTimersByTime(500);
      await tick();

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('menu')).toBe(null);

      dispatchTouch(trigger, 'touchend', []);
      dispatchTouch(trigger, 'touchstart', [firstTouch]);
      dispatchTouch(trigger, 'touchstart', touches);
      vi.advanceTimersByTime(500);
      await tick();

      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('menu')).toBe(null);
    });

    it('delays outside-press dismissal after opening from a long press', async () => {
      render(ContextMenuTriggerHost, { props: { scenario: 'basic' } });

      const trigger = screen.getByTestId('trigger');
      dispatchTouch(trigger, 'touchstart', [makeTouch(trigger, 100, 100)]);
      vi.advanceTimersByTime(500);
      await tick();

      await fireEvent.mouseDown(document.body);
      await tick();
      expect(screen.queryByRole('menu')).not.toBe(null);

      vi.advanceTimersByTime(500);
      await tick();
      await fireEvent.mouseDown(document.body);
      await tick();
      expect(screen.queryByRole('menu')).toBe(null);
    });

    it('does not open on long press when disabled', async () => {
      const onOpenChange = vi.fn();

      render(ContextMenuTriggerHost, { props: { scenario: 'disabled', onOpenChange } });

      const trigger = screen.getByTestId('trigger');
      dispatchTouch(trigger, 'touchstart', [makeTouch(trigger, 100, 100)]);

      vi.advanceTimersByTime(500);
      await tick();

      expect(screen.queryByTestId('popup')).toBe(null);
      expect(onOpenChange.mock.calls.length).toBe(0);
    });
  });
});
