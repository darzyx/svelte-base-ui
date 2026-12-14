import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { REASONS } from '../../internals/reasons.js';
import CreateHoverHost from '../__fixtures__/CreateHoverHost.svelte';

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

afterEach(() => {
  cleanup();
});

describe('createHoverReferenceInteraction', () => {
  it('updates the handleClose options during render', async () => {
    let blockPointerEvents: boolean | undefined;

    const { rerender } = render(CreateHoverHost, {
      props: {
        mode: 'handle-close-update',
        block: false,
        onBlockPointerEvents: (val: boolean | undefined) => {
          blockPointerEvents = val;
        },
      },
    });
    expect(blockPointerEvents).toBe(false);

    await rerender({
      mode: 'handle-close-update',
      block: true,
      onBlockPointerEvents: (val: boolean | undefined) => {
        blockPointerEvents = val;
      },
    });
    expect(blockPointerEvents).toBe(true);
  });

  it('does not treat child target as inactive when handlers are on a wrapper', async () => {
    const onOpenChange = vi.fn();

    render(CreateHoverHost, {
      props: { mode: 'wrapper-child', onOpenChange },
    });

    const wrapper = screen.getByTestId('wrapper');
    const trigger = screen.getByTestId('trigger');

    await fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(wrapper);
    await fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

    await flushMicrotasks();

    expect(onOpenChange).toHaveBeenCalledTimes(0);
    expect(screen.queryByRole('tooltip')).not.toBe(null);
  });

  it('does not treat a synthetic child target as inactive when the native path differs', async () => {
    const onOpenChange = vi.fn();

    render(CreateHoverHost, {
      props: { mode: 'wrapper-skewed-path', onOpenChange },
    });

    const wrapper = screen.getByTestId('wrapper');
    const trigger = screen.getByTestId('trigger');
    const otherTrigger = screen.getByTestId('other-trigger');
    const child = screen.getByTestId('child');

    await fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(trigger);

    const event = new MouseEvent('mousemove', { bubbles: true });
    Object.defineProperties(event, {
      composedPath: {
        configurable: true,
        value: () => [otherTrigger, wrapper, wrapper.parentElement ?? document.body],
      },
      movementX: {
        configurable: true,
        value: 10,
      },
      movementY: {
        configurable: true,
        value: 0,
      },
    });

    await fireEvent(child, event);
    await flushMicrotasks();

    expect(onOpenChange).toHaveBeenCalledTimes(0);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('treats disabled child trigger as inactive in wrapper fallback mode', async () => {
    const onOpenChange = vi.fn();

    render(CreateHoverHost, {
      props: { mode: 'wrapper-disabled-child', onOpenChange },
    });

    const activeTrigger = screen.getByTestId('active-trigger');
    const wrapper = screen.getByTestId('inactive-wrapper');
    const disabledTrigger = screen.getByTestId('disabled-trigger');

    await fireEvent.pointerEnter(activeTrigger, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(activeTrigger);
    await fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
    await fireEvent.mouseMove(disabledTrigger, { movementX: 10, movementY: 0 });

    await flushMicrotasks();

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('tooltip')).not.toBe(null);
  });

  it('reopens immediately for same trigger in delegated wrapper mode during close transition', async () => {
    const onOpenChange = vi.fn();
    let closeFromHover: (() => void) | null = null;

    render(CreateHoverHost, {
      props: {
        mode: 'wrapper-reopen-transition',
        onOpenChange,
        onCloseFromHoverReady: (fn: () => void) => {
          closeFromHover = fn;
        },
      },
    });

    const wrapper = screen.getByTestId('wrapper');
    await flushMicrotasks();

    flushSync(() => {
      closeFromHover?.();
    });

    await flushMicrotasks();
    expect(screen.queryByRole('tooltip')).toBe(null);

    await fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(wrapper);
    await flushMicrotasks();

    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange.mock.calls[1]?.[0]).toBe(true);
    expect(screen.queryByRole('tooltip')).not.toBe(null);
  });

  it('reopens immediately when close transition state is provided externally', async () => {
    const onOpenChange = vi.fn();
    let closeFromHover: (() => void) | null = null;

    render(CreateHoverHost, {
      props: {
        mode: 'wrapper-reopen-external',
        onOpenChange,
        onCloseFromHoverReady: (fn: () => void) => {
          closeFromHover = fn;
        },
      },
    });

    const wrapper = screen.getByTestId('wrapper');
    await flushMicrotasks();

    flushSync(() => {
      closeFromHover?.();
    });

    await flushMicrotasks();
    expect(screen.queryByRole('tooltip')).toBe(null);

    await fireEvent.pointerEnter(wrapper, { pointerType: 'mouse' });
    await fireEvent.mouseEnter(wrapper);
    await flushMicrotasks();

    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange.mock.calls[1]?.[0]).toBe(true);
    expect(screen.queryByRole('tooltip')).not.toBe(null);
  });

  describe('hover semantics', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('opens on mouseenter', async () => {
      render(CreateHoverHost);

      await fireEvent.mouseEnter(screen.getByRole('button'));
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      await flushMicrotasks();
    });

    it('closes on mouseleave', async () => {
      render(CreateHoverHost);

      await fireEvent.mouseEnter(screen.getByRole('button'));
      await fireEvent.mouseLeave(screen.getByRole('button'));

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('closes when the pointer moves onto the floating element without safePolygon', async () => {
      render(CreateHoverHost);

      await fireEvent.mouseEnter(screen.getByRole('button'));
      await flushMicrotasks();

      await fireEvent(
        screen.getByRole('button'),
        new MouseEvent('mouseleave', { relatedTarget: screen.getByRole('tooltip') }),
      );

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    describe('prop: delay', () => {
      it('symmetric number', async () => {
        render(CreateHoverHost, { props: { delay: 1000 } });

        await fireEvent.mouseEnter(screen.getByRole('button'));

        flushSync(() => {
          vi.advanceTimersByTime(999);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        flushSync(() => {
          vi.advanceTimersByTime(1);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      });

      it('open', async () => {
        render(CreateHoverHost, { props: { delay: { open: 500 } } });

        await fireEvent.mouseEnter(screen.getByRole('button'));

        flushSync(() => {
          vi.advanceTimersByTime(499);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        flushSync(() => {
          vi.advanceTimersByTime(1);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      });

      it('close', async () => {
        render(CreateHoverHost, { props: { delay: { close: 500 } } });

        await fireEvent.mouseEnter(screen.getByRole('button'));
        await fireEvent.mouseLeave(screen.getByRole('button'));

        flushSync(() => {
          vi.advanceTimersByTime(499);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        flushSync(() => {
          vi.advanceTimersByTime(1);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });

      it('open with close 0', async () => {
        render(CreateHoverHost, { props: { delay: { open: 500 } } });

        await fireEvent.mouseEnter(screen.getByRole('button'));

        flushSync(() => {
          vi.advanceTimersByTime(499);
        });

        await fireEvent.mouseLeave(screen.getByRole('button'));

        flushSync(() => {
          vi.advanceTimersByTime(1);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });

      it('restMs + nullish open delay should respect restMs', async () => {
        render(CreateHoverHost, { props: { restMs: 100, delay: { close: 100 } } });

        await fireEvent.mouseEnter(screen.getByRole('button'));

        flushSync(() => {
          vi.advanceTimersByTime(99);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    it('restMs', async () => {
      render(CreateHoverHost, { props: { restMs: 100 } });

      const button = screen.getByRole('button');
      const originalDispatchEvent = button.dispatchEvent;
      const spy = vi.spyOn(button, 'dispatchEvent').mockImplementation((event) => {
        Object.defineProperty(event, 'movementX', { value: 10 });
        Object.defineProperty(event, 'movementY', { value: 10 });
        return originalDispatchEvent.call(button, event);
      });

      try {
        await fireEvent.mouseMove(button);
        flushSync(() => {
          vi.advanceTimersByTime(99);
        });

        await fireEvent.mouseMove(button);
        flushSync(() => {
          vi.advanceTimersByTime(1);
        });
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

        await fireEvent.mouseMove(button);
        flushSync(() => {
          vi.advanceTimersByTime(100);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      } finally {
        spy.mockRestore();
      }
    });

    it('restMs does not reset timer for minor mouse movement', async () => {
      render(CreateHoverHost, { props: { restMs: 100 } });

      const button = screen.getByRole('button');
      const originalDispatchEvent = button.dispatchEvent;
      const spy = vi.spyOn(button, 'dispatchEvent').mockImplementation((event) => {
        Object.defineProperty(event, 'movementX', { value: 1 });
        Object.defineProperty(event, 'movementY', { value: 0 });
        return originalDispatchEvent.call(button, event);
      });

      try {
        await fireEvent.mouseMove(button);
        flushSync(() => {
          vi.advanceTimersByTime(99);
        });

        await fireEvent.mouseMove(button);
        flushSync(() => {
          vi.advanceTimersByTime(1);
        });
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      } finally {
        spy.mockRestore();
      }
    });

    it('reports the hover reason', async () => {
      const reasons: string[] = [];

      render(CreateHoverHost, {
        props: {
          mode: 'reason',
          onOpenChange: (_open: boolean, details: { reason: string }) => {
            reasons.push(details.reason);
          },
        },
      });

      const button = screen.getByRole('button');
      await fireEvent.mouseEnter(button);
      await flushMicrotasks();
      await fireEvent.mouseLeave(button);

      expect(reasons).toEqual([REASONS.triggerHover, REASONS.triggerHover]);
    });
  });
});
