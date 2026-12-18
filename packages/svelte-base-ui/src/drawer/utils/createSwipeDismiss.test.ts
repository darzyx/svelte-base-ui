import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { firePointer, flushMicrotasks } from '../__fixtures__/pointerTestUtils.js';
import SwipeDismissHost from './__fixtures__/SwipeDismissHost.svelte';

function createTouch(target: EventTarget, point: { clientX: number; clientY: number }) {
  if (typeof Touch === 'function') {
    try {
      return new Touch({
        identifier: 1,
        target,
        ...point,
      });
    } catch {
      // Fall back to a touch-like object when Touch cannot be constructed.
    }
  }

  return point;
}

describe('createSwipeDismiss', () => {
  it('does not start swiping within a scrollable element when ignoreScrollableAncestors is true', async () => {
    const onSwipeStart = vi.fn();

    render(SwipeDismissHost, {
      testId: 'root',
      directions: ['down'],
      ignoreScrollableAncestors: true,
      childVariant: 'scrollable-pointer',
      onSwipeStart,
    });

    const root = screen.getByTestId('root');
    const scroll = screen.getByTestId('scroll') as HTMLDivElement;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    if (scroll.scrollHeight <= scroll.clientHeight) {
      const scrollHeightDescriptor = Object.getOwnPropertyDescriptor(scroll, 'scrollHeight');
      if (!scrollHeightDescriptor || scrollHeightDescriptor.configurable) {
        Object.defineProperty(scroll, 'scrollHeight', { value: 200, configurable: true });
      }

      const clientHeightDescriptor = Object.getOwnPropertyDescriptor(scroll, 'clientHeight');
      if (!clientHeightDescriptor || clientHeightDescriptor.configurable) {
        Object.defineProperty(scroll, 'clientHeight', { value: 100, configurable: true });
      }
    }

    try {
      fireEvent.pointerDown(scroll, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 100,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
      });

      await flushMicrotasks();

      fireEvent.pointerMove(scroll, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 150,
        bubbles: true,
        movementX: 0,
        movementY: 50,
      });

      await flushMicrotasks();

      expect(onSwipeStart).not.toHaveBeenCalled();
      expect(root.style.getPropertyValue('--y')).toBe('0px');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not prevent touch scrolling during swipe interactions', async () => {
    render(SwipeDismissHost);
    const element = screen.getByTestId('el');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // First move establishes the baseline (iOS pointermove delay handling).
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // Move up (unsupported) should not block the default touch scroll behavior.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 50,
      bubbles: true,
      movementX: 0,
      movementY: -50,
    });

    await flushMicrotasks();

    const touchMoveBefore = new Event('touchmove', { bubbles: true, cancelable: true });
    element.dispatchEvent(touchMoveBefore);
    expect(touchMoveBefore.defaultPrevented).toBe(false);

    // Once a supported direction is detected, touchmove should still not be prevented.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 150,
      bubbles: true,
      movementX: 0,
      movementY: 100,
    });

    await flushMicrotasks();

    const touchMoveAfter = new Event('touchmove', { bubbles: true, cancelable: true });
    element.dispatchEvent(touchMoveAfter);
    expect(touchMoveAfter.defaultPrevented).toBe(false);
  });

  it('fires onProgress relative to the element size', async () => {
    const onProgress = vi.fn();
    render(SwipeDismissHost, {
      testId: 'progress',
      directions: ['right'],
      onProgress,
    });
    const element = screen.getByTestId('progress');

    const widthDescriptor = Object.getOwnPropertyDescriptor(element, 'offsetWidth');
    if (!widthDescriptor || widthDescriptor.configurable) {
      Object.defineProperty(element, 'offsetWidth', { value: 200, configurable: true });
    }

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 50,
      clientY: 0,
      bubbles: true,
      movementX: 50,
      movementY: 0,
    });

    await flushMicrotasks();

    const progress = onProgress.mock.calls.at(-1)?.[0];
    expect(progress).toBeCloseTo(0.25, 2);
  });

  it('continues firing onProgress when swipe progress is clamped', async () => {
    const onProgress = vi.fn();
    render(SwipeDismissHost, {
      testId: 'progress',
      directions: ['right'],
      onProgress,
    });
    const element = screen.getByTestId('progress');

    const widthDescriptor = Object.getOwnPropertyDescriptor(element, 'offsetWidth');
    if (!widthDescriptor || widthDescriptor.configurable) {
      Object.defineProperty(element, 'offsetWidth', { value: 200, configurable: true });
    }

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // Baseline move.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 50,
      clientY: 0,
      bubbles: true,
      movementX: 50,
      movementY: 0,
    });

    await flushMicrotasks();

    const callsAfterForward = onProgress.mock.calls.length;

    // Move past the starting point in the opposite direction; progress is clamped to 0.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: -10,
      clientY: 0,
      bubbles: true,
      movementX: -60,
      movementY: 0,
    });

    await flushMicrotasks();

    const callsAfterReverse = onProgress.mock.calls.length;
    expect(callsAfterReverse).toBeGreaterThan(callsAfterForward);

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: -20,
      clientY: 0,
      bubbles: true,
      movementX: -10,
      movementY: 0,
    });

    await flushMicrotasks();

    expect(onProgress.mock.calls.length).toBeGreaterThan(callsAfterReverse);
    expect(onProgress.mock.calls.at(-1)?.[0]).toBe(0);
  });

  it('applies exponential damping for opposite-direction movement', async () => {
    render(SwipeDismissHost);
    const element = screen.getByTestId('el');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();
    expect(element.style.transition).toBe('none');

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 50,
      bubbles: true,
      movementX: 0,
      movementY: -50,
    });

    await flushMicrotasks();

    expect(element.style.getPropertyValue('--y')).not.toBe('0px');
  });

  it('preserves inline transform and transition when resetting drag styles', async () => {
    render(SwipeDismissHost, {
      testId: 'styled',
      showResetButton: true,
      extraStyle: {
        transform: 'scale(0.9)',
        transition: 'opacity 200ms ease',
      },
    });
    const element = screen.getByTestId('styled');
    const initialTransform = element.style.transform;
    const initialTransition = element.style.transition;

    async function moveTo(clientY: number, movementY: number) {
      fireEvent.pointerMove(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY,
      });

      await flushMicrotasks();
    }

    expect(initialTransform).not.toBe('');
    expect(initialTransition).not.toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    await flushMicrotasks();

    expect(element.style.transform).toBe(initialTransform);
    expect(element.style.transition).toBe(initialTransition);

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    await moveTo(0, 0);
    await moveTo(12, 12);
    await moveTo(16, 4);

    fireEvent.pointerUp(element, {
      pointerId: 1,
      clientX: 0,
      clientY: 16,
      bubbles: true,
    });

    await flushMicrotasks();

    expect(element.style.transform).toBe(initialTransform);
    expect(element.style.transition).toBe(initialTransition);
  });

  it('applies the drag transform imperatively while swiping', async () => {
    render(SwipeDismissHost);
    const element = screen.getByTestId('el');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // The first move only establishes the drag baseline.
    fireEvent.pointerMove(element, {
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 40,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 40,
    });

    await flushMicrotasks();

    expect(element.style.transition).toBe('none');
    expect(element.style.transform).toMatch(/translate3d\(0px, ?40px, ?0(?:px)?\)/);
    expect(element.style.getPropertyValue('--y')).toBe('40px');
  });

  it('keeps the drag transform on a render that lags behind the swiping state', async () => {
    let initialGetDragStyles: (() => Record<string, string | undefined>) | undefined;

    render(SwipeDismissHost, {
      onCaptureGetDragStyles: (fn: () => Record<string, string | undefined>) => {
        initialGetDragStyles = fn;
      },
    });
    const element = screen.getByTestId('el');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // The first move only establishes the drag baseline.
    fireEvent.pointerMove(element, {
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 40,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 40,
    });

    await flushMicrotasks();

    // The gesture is active: `isSwipingRef` is true and the transform was written imperatively.
    expect(element.style.transition).toBe('none');

    // The captured `getDragStyles` from before swiping started must still emit `transition: 'none'`
    // and the current drag transform so reconciling it onto the DOM does not strip the transform.
    expect(initialGetDragStyles).toBeDefined();
    const laggingStyles = initialGetDragStyles?.() ?? {};
    expect(laggingStyles.transition).toBe('none');
    expect(laggingStyles.transform).toMatch(/translate3d\(0px, ?40px, ?0(?:px)?\)/);
  });

  it('respects custom swipeThreshold', async () => {
    const onDismiss = vi.fn();

    render(SwipeDismissHost, {
      swipeThreshold: 10,
      onDismiss,
    });
    const element = screen.getByTestId('el');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // Baseline move.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    // Move beyond the custom 10px threshold.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
      movementX: 0,
      movementY: 20,
    });

    await flushMicrotasks();

    fireEvent.pointerUp(element, {
      pointerId: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
    });

    await flushMicrotasks();

    expect(onDismiss).toHaveBeenCalled();
  });

  it('snapshots swipeThreshold for the active gesture', async () => {
    const onDismiss = vi.fn();

    const { rerender } = render(SwipeDismissHost, {
      swipeThreshold: 50,
      onDismiss,
    });
    const element = screen.getByTestId('el');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
    });

    await rerender({
      swipeThreshold: 10,
      onDismiss,
    });

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
    });
    fireEvent.pointerUp(element, {
      pointerId: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
    });

    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 2,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    fireEvent.pointerMove(element, {
      pointerId: 2,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
    });
    fireEvent.pointerMove(element, {
      pointerId: 2,
      buttons: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
    });
    fireEvent.pointerUp(element, {
      pointerId: 2,
      clientX: 0,
      clientY: 20,
      bubbles: true,
    });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('fires onSwipingChange on start and end', async () => {
    const onSwipingChange = vi.fn();

    render(SwipeDismissHost, {
      testId: 'swiping',
      onSwipingChange,
    });
    const element = screen.getByTestId('swiping');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerUp(element, {
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
    });

    await flushMicrotasks();

    expect(onSwipingChange).toHaveBeenCalledTimes(2);
    expect(onSwipingChange).toHaveBeenNthCalledWith(1, true);
    expect(onSwipingChange).toHaveBeenLastCalledWith(false);
  });

  it('cancels pointer swipe when the primary mouse button is released without pointerup', async () => {
    const onDismiss = vi.fn();
    const onSwipingChange = vi.fn();

    render(SwipeDismissHost, {
      testId: 'pointer-cancel',
      onDismiss,
      onSwipingChange,
    });
    const element = screen.getByTestId('pointer-cancel');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 12,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 12,
    });

    await flushMicrotasks();

    expect(onSwipingChange).toHaveBeenCalledWith(true);
    expect(element.style.getPropertyValue('--y')).not.toBe('0px');

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 0,
      clientX: 0,
      clientY: 16,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 4,
    });

    await flushMicrotasks();

    expect(onSwipingChange).toHaveBeenLastCalledWith(false);
    expect(element.style.getPropertyValue('--y')).toBe('0px');
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 0,
      clientX: 0,
      clientY: 40,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 24,
    });

    await flushMicrotasks();

    expect(element.style.getPropertyValue('--y')).toBe('0px');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('commits the swipe when the primary button is released past the threshold without pointerup', async () => {
    const onDismiss = vi.fn();
    const onCancel = vi.fn();

    render(SwipeDismissHost, {
      testId: 'flick-release',
      onDismiss,
      onCancel,
    });
    const element = screen.getByTestId('flick-release');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    // First move establishes the start position; the second provides the displacement.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    // On a fast trackpad flick the click releases just before pointerup, producing a trailing
    // `buttons: 0` pointermove. It must commit the gesture (past the threshold here), not cancel it.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 0,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('uses the final buttons:0 release move to decide dismissal when it crosses the threshold', async () => {
    const onDismiss = vi.fn();
    const onCancel = vi.fn();

    render(SwipeDismissHost, {
      testId: 'release-move',
      onDismiss,
      onCancel,
    });
    const element = screen.getByTestId('release-move');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    // Last pressed move stays just BELOW the 40px threshold.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 35,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    // The trailing `buttons: 0` release move is the one that carries the threshold-crossing
    // displacement; it must be applied before the release is decided.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 0,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      pointerType: 'mouse',
    });
    await flushMicrotasks();

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('resets swiping when touch ends over a scrollable descendant', async () => {
    const onSwipingChange = vi.fn();

    render(SwipeDismissHost, {
      testId: 'touch-root',
      mode: 'touch',
      childVariant: 'scrollable-touch',
      onSwipingChange,
    });

    const root = screen.getByTestId('touch-root');
    const scroll = screen.getByTestId('touch-scroll');

    const scrollHeightDescriptor = Object.getOwnPropertyDescriptor(scroll, 'scrollHeight');
    if (!scrollHeightDescriptor || scrollHeightDescriptor.configurable) {
      Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    }

    const clientHeightDescriptor = Object.getOwnPropertyDescriptor(scroll, 'clientHeight');
    if (!clientHeightDescriptor || clientHeightDescriptor.configurable) {
      Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    }

    fireEvent.touchStart(root, {
      touches: [
        createTouch(root, {
          clientX: 0,
          clientY: 0,
        }),
      ],
    });

    await flushMicrotasks();

    fireEvent.touchMove(root, {
      touches: [
        createTouch(root, {
          clientX: 0,
          clientY: 20,
        }),
      ],
    });

    await flushMicrotasks();

    fireEvent.touchEnd(scroll, {
      changedTouches: [
        createTouch(scroll, {
          clientX: 0,
          clientY: 20,
        }),
      ],
    });

    await flushMicrotasks();

    expect(onSwipingChange).toHaveBeenCalledTimes(2);
    expect(onSwipingChange).toHaveBeenNthCalledWith(1, true);
    expect(onSwipingChange).toHaveBeenLastCalledWith(false);
    expect(root.style.getPropertyValue('--y')).toBe('0px');
  });

  it('allows onRelease to override dismissal', async () => {
    const onDismiss = vi.fn();
    const onRelease = vi.fn((): false => false);

    render(SwipeDismissHost, {
      testId: 'release',
      swipeThreshold: 10,
      onDismiss,
      onRelease,
    });
    const element = screen.getByTestId('release');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
      movementX: 0,
      movementY: 20,
    });

    await flushMicrotasks();

    fireEvent.pointerUp(element, {
      pointerId: 1,
      clientX: 0,
      clientY: 20,
      bubbles: true,
    });

    await flushMicrotasks();

    expect(onRelease).toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('provides swipe velocity on release', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity',
        directions: ['right'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        movementX: 0,
        movementY: 0,
        timeStamp: 1100,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 50,
        clientY: 0,
        bubbles: true,
        movementX: 50,
        movementY: 0,
        timeStamp: 1200,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 1,
        clientX: 50,
        clientY: 0,
        bubbles: true,
        timeStamp: 1300,
      });

      await flushMicrotasks();

      const details = onRelease.mock.calls[0]?.[0];
      expect(details?.velocityX).toBeCloseTo(0.25, 2);
      expect(details?.velocityY).toBeCloseTo(0, 2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('provides release velocity from the latest swipe movement', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity-latest',
        directions: ['right'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity-latest');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        movementX: 0,
        movementY: 0,
        timeStamp: 1100,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 50,
        clientY: 0,
        bubbles: true,
        movementX: 50,
        movementY: 0,
        timeStamp: 1200,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 70,
        clientY: 0,
        bubbles: true,
        movementX: 20,
        movementY: 0,
        timeStamp: 1216,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 1,
        clientX: 70,
        clientY: 0,
        bubbles: true,
        timeStamp: 1224,
      });

      await flushMicrotasks();

      const details = onRelease.mock.calls[0]?.[0];
      expect(details?.releaseVelocityX).toBeCloseTo(1.25, 2);
      expect(details?.releaseVelocityY).toBeCloseTo(0, 2);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    { trailingTime: 1040, releaseTime: 1048, expectedVelocity: 2.5 },
    { trailingTime: 1040, releaseTime: 1113, expectedVelocity: 0 },
    { trailingTime: 1113, releaseTime: 1121, expectedVelocity: 0 },
  ])(
    'handles a stationary move at $trailingTime and release at $releaseTime',
    async ({ trailingTime, releaseTime, expectedVelocity }) => {
      const onRelease = vi.fn();

      vi.useFakeTimers();
      try {
        render(SwipeDismissHost, {
          testId: 'release-velocity-trailing-sample',
          directions: ['down'],
          onRelease,
        });
        const element = screen.getByTestId('release-velocity-trailing-sample');

        firePointer.down(element, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 0,
          clientY: 0,
          bubbles: true,
          pointerType: 'mouse',
          movementX: 0,
          movementY: 0,
          timeStamp: 1000,
        });

        await flushMicrotasks();

        firePointer.move(element, {
          pointerId: 1,
          buttons: 1,
          clientX: 0,
          clientY: 20,
          bubbles: true,
          movementX: 0,
          movementY: 20,
          timeStamp: 1008,
        });

        await flushMicrotasks();

        firePointer.move(element, {
          pointerId: 1,
          buttons: 1,
          clientX: 0,
          clientY: 40,
          bubbles: true,
          movementX: 0,
          movementY: 20,
          timeStamp: 1016,
        });

        await flushMicrotasks();

        firePointer.move(element, {
          pointerId: 1,
          buttons: 1,
          clientX: 0,
          clientY: 60,
          bubbles: true,
          movementX: 0,
          movementY: 20,
          timeStamp: 1024,
        });

        await flushMicrotasks();

        firePointer.move(element, {
          pointerId: 1,
          buttons: 1,
          clientX: 0,
          clientY: 80,
          bubbles: true,
          movementX: 0,
          movementY: 20,
          timeStamp: 1032,
        });

        await flushMicrotasks();

        // Chrome on Android emits an effectively stationary sample right before `pointerup`.
        firePointer.move(element, {
          pointerId: 1,
          buttons: 1,
          clientX: 0,
          clientY: 80.5,
          bubbles: true,
          movementX: 0,
          movementY: 0.5,
          timeStamp: trailingTime,
        });

        await flushMicrotasks();

        firePointer.up(element, {
          pointerId: 1,
          clientX: 0,
          clientY: 80.5,
          bubbles: true,
          timeStamp: releaseTime,
        });

        await flushMicrotasks();

        // Keep the last moving sample (20px / 8ms), unless it is older than 80ms.
        const details = onRelease.mock.calls[0]?.[0];
        expect(details?.releaseVelocityY).toBeCloseTo(expectedVelocity, 4);
        expect(details?.releaseVelocityX).toBeCloseTo(0, 2);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it.each([
    {
      name: '60 Hz input',
      moves: [
        [1016, 14.4],
        [1032, 28.8],
        [1048, 43.2],
        [1064, 57.6],
      ] as [number, number][],
      release: [1080, 57.6] as [number, number],
      expected: 0.9,
    },
    {
      name: '120 Hz input',
      moves: [
        [1008, 7.2],
        [1016, 14.4],
        [1024, 21.6],
        [1032, 28.8],
      ] as [number, number][],
      release: [1040, 28.8] as [number, number],
      expected: 0.9,
    },
    {
      name: 'a slower final step',
      moves: [
        [1008, 10],
        [1016, 20],
        [1024, 30],
        [1032, 31],
      ] as [number, number][],
      release: [1040, 31] as [number, number],
      expected: 0.125,
    },
    {
      name: 'a flick after a pause',
      moves: [
        [1008, 10],
        [1016, 20],
        [1216, 30],
        [1224, 40],
      ] as [number, number][],
      release: [1232, 40] as [number, number],
      expected: 1.25,
    },
    {
      // 8px over 2ms is floored to 4ms.
      name: 'near-simultaneous samples',
      moves: [
        [1008, 10],
        [1010, 18],
      ] as [number, number][],
      release: [1018, 18] as [number, number],
      expected: 2,
    },
  ])(
    'measures release velocity from the latest movement ($name)',
    async ({ moves, release, expected }) => {
      const onRelease = vi.fn();

      vi.useFakeTimers();
      try {
        render(SwipeDismissHost, {
          testId: 'release-velocity-latest-movement',
          directions: ['down'],
          onRelease,
        });
        const element = screen.getByTestId('release-velocity-latest-movement');

        firePointer.down(element, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 0,
          clientY: 0,
          bubbles: true,
          pointerType: 'mouse',
          movementX: 0,
          movementY: 0,
          timeStamp: 1000,
        });

        await flushMicrotasks();

        let lastY = 0;
        for (const [timeStamp, clientY] of moves) {
          firePointer.move(element, {
            pointerId: 1,
            buttons: 1,
            clientX: 0,
            clientY,
            bubbles: true,
            movementX: 0,
            movementY: clientY - lastY,
            timeStamp,
          });
          lastY = clientY;
          await flushMicrotasks();
        }

        firePointer.up(element, {
          pointerId: 1,
          clientX: 0,
          clientY: release[1],
          bubbles: true,
          timeStamp: release[0],
        });

        await flushMicrotasks();

        const details = onRelease.mock.calls[0]?.[0];
        expect(details?.releaseVelocityY).toBeCloseTo(expected, 4);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it('keeps release velocity when moves arrive sparsely', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity-sparse',
        directions: ['down'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity-sparse');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 20,
        bubbles: true,
        movementX: 0,
        movementY: 20,
        timeStamp: 1060,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 200,
        bubbles: true,
        movementX: 0,
        movementY: 180,
        timeStamp: 1120,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 200.5,
        bubbles: true,
        movementX: 0,
        movementY: 0.5,
        timeStamp: 1128,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 1,
        clientX: 0,
        clientY: 200.5,
        bubbles: true,
        timeStamp: 1136,
      });

      await flushMicrotasks();

      // Keep the last moving sample: 180px over 60ms.
      const details = onRelease.mock.calls[0]?.[0];
      expect(details?.releaseVelocityY).toBeCloseTo(3, 4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('measures release velocity from the first move rather than the press', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity-held-press',
        directions: ['down'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity-held-press');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      // The first move arrives 200ms after the press and re-anchors the drag origin.
      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 5,
        bubbles: true,
        movementX: 0,
        movementY: 5,
        timeStamp: 1200,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 15,
        bubbles: true,
        movementX: 0,
        movementY: 10,
        timeStamp: 1208,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 1,
        clientX: 0,
        clientY: 15,
        bubbles: true,
        timeStamp: 1216,
      });

      await flushMicrotasks();

      // 10px over 8ms. Measuring from the press would report 0.05.
      const details = onRelease.mock.calls[0]?.[0];
      expect(details?.releaseVelocityY).toBeCloseTo(1.25, 4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('decays release velocity while the pointer stays pinned', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity-pinned',
        directions: ['down'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity-pinned');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 20,
        bubbles: true,
        movementX: 0,
        movementY: 20,
        timeStamp: 1016,
      });

      await flushMicrotasks();

      // An off-screen mouse keeps emitting moves at the pinned coordinates.
      for (const timeStamp of [1032, 1048, 1064]) {
        firePointer.move(element, {
          pointerId: 1,
          buttons: 1,
          clientX: 0,
          clientY: 20,
          bubbles: true,
          movementX: 0,
          movementY: 0,
          timeStamp,
        });

        await flushMicrotasks();
      }

      firePointer.up(element, {
        pointerId: 1,
        clientX: 0,
        clientY: 20,
        bubbles: true,
        timeStamp: 1072,
      });

      await flushMicrotasks();

      // Repeated stationary samples clear the velocity from the last movement.
      const details = onRelease.mock.calls[0]?.[0];
      expect(details?.releaseVelocityY).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not report a previous gesture velocity for a release without movement', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity-stale',
        directions: ['down'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity-stale');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 40,
        bubbles: true,
        movementX: 0,
        movementY: 40,
        timeStamp: 1008,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 120,
        bubbles: true,
        movementX: 0,
        movementY: 80,
        timeStamp: 1016,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 1,
        clientX: 0,
        clientY: 120,
        bubbles: true,
        timeStamp: 1024,
      });

      await flushMicrotasks();

      expect(onRelease.mock.calls[0]?.[0]?.releaseVelocityY).toBeGreaterThan(1);

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 2,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 5000,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 2,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        timeStamp: 5016,
      });

      await flushMicrotasks();

      const secondRelease = onRelease.mock.calls[1]?.[0];
      expect(secondRelease?.releaseVelocityY).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('clamps short swipe durations when computing velocity', async () => {
    const onRelease = vi.fn();

    vi.useFakeTimers();
    try {
      render(SwipeDismissHost, {
        testId: 'release-velocity-short',
        directions: ['right'],
        onRelease,
      });
      const element = screen.getByTestId('release-velocity-short');

      firePointer.down(element, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        pointerType: 'mouse',
        movementX: 0,
        movementY: 0,
        timeStamp: 1000,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 0,
        bubbles: true,
        movementX: 0,
        movementY: 0,
        timeStamp: 1005,
      });

      await flushMicrotasks();

      firePointer.move(element, {
        pointerId: 1,
        buttons: 1,
        clientX: 30,
        clientY: 0,
        bubbles: true,
        movementX: 30,
        movementY: 0,
        timeStamp: 1010,
      });

      await flushMicrotasks();

      firePointer.up(element, {
        pointerId: 1,
        clientX: 30,
        clientY: 0,
        bubbles: true,
        timeStamp: 1015,
      });

      await flushMicrotasks();

      const details = onRelease.mock.calls[0]?.[0];
      expect(details?.velocityX).toBeCloseTo(0.6, 2);
      expect(details?.velocityY).toBeCloseTo(0, 2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores pointer interactions that were default prevented', async () => {
    const onSwipeStart = vi.fn();

    render(SwipeDismissHost, {
      testId: 'root',
      directions: ['down'],
      childVariant: 'prevented-pointer',
      onSwipeStart,
    });

    const root = screen.getByTestId('root');
    const child = screen.getByTestId('child');

    fireEvent.pointerDown(child, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 100,
      bubbles: true,
      pointerType: 'mouse',
      movementX: 0,
      movementY: 0,
    });

    await flushMicrotasks();

    fireEvent.pointerMove(child, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 150,
      bubbles: true,
      movementX: 0,
      movementY: 50,
    });

    await flushMicrotasks();

    expect(onSwipeStart).not.toHaveBeenCalled();
    expect(root.style.getPropertyValue('--y')).toBe('0px');
  });

  it('dismisses in the direction onRelease returns when the gesture has no attributed direction', async () => {
    const onDismiss = vi.fn();
    const onRelease = vi.fn((): 'down' => 'down');

    render(SwipeDismissHost, {
      testId: 'release',
      directions: ['up', 'down'],
      onDismiss,
      onRelease,
    });
    const element = screen.getByTestId('release');

    fireEvent.pointerDown(element, {
      button: 0,
      buttons: 1,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      pointerType: 'mouse',
    });
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 0,
      clientY: 0,
      bubbles: true,
    });
    // Mostly horizontal, so neither `up` nor `down` is attributed.
    fireEvent.pointerMove(element, {
      pointerId: 1,
      buttons: 1,
      clientX: 60,
      clientY: 5,
      bubbles: true,
    });
    fireEvent.pointerUp(element, {
      pointerId: 1,
      clientX: 60,
      clientY: 5,
      bubbles: true,
    });
    await flushMicrotasks();

    expect(onRelease).toHaveBeenCalledTimes(1);
    expect(onRelease.mock.calls[0]).toEqual([expect.objectContaining({ direction: undefined })]);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith(expect.anything(), { direction: 'down' });
  });
});
