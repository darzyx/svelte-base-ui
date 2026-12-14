import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { firePointer, flushMicrotasks } from '../__fixtures__/pointerTestUtils.js';
import type { DrawerSnapPoint, DrawerSnapPointChangeEventDetails } from '../types.js';
import DrawerViewportHost from './__fixtures__/DrawerViewportHost.svelte';

function createTouch(target: EventTarget, point: { clientX: number; clientY: number }) {
  if (typeof Touch === 'function') {
    return new Touch({ identifier: 1, target, ...point });
  }
  return point;
}

function createNativeTouchMove(target: EventTarget, point: { clientX: number; clientY: number }) {
  const touchMove = new Event('touchmove', { bubbles: true, cancelable: true });
  Object.defineProperty(touchMove, 'touches', {
    value: [createTouch(target, point)],
    configurable: true,
  });
  return touchMove;
}

describe('<Drawer.Viewport /> (cross-axis, snap-points & lifecycle)', () => {
  it('allows horizontal swipe dismiss from a vertical scroll container', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 20;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 20 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 20, clientY: 20 })],
      });
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not prevent a sub-slop first touchmove over cross-axis scrollable content', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 100 })],
      });
      const firstMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 97 })],
      });
      expect(firstMoveDispatched).toBe(true);

      const secondMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 60 })],
      });
      expect(secondMoveDispatched).toBe(true);

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 100, clientY: 60 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('claims the gesture once the drawer axis passes the slop over cross-axis scrollable content', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 100 })],
      });
      const ambiguousMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 103, clientY: 101 })],
      });
      expect(ambiguousMoveDispatched).toBe(true);

      const drawerAxisMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 112, clientY: 101 })],
      });
      expect(drawerAxisMoveDispatched).toBe(false);

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 112, clientY: 101 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('yields the gesture when the browser commits to a native cross-axis scroll', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 100 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 97 })],
      });

      const nonCancelableMove = new Event('touchmove', { bubbles: true, cancelable: false });
      Object.defineProperty(nonCancelableMove, 'touches', {
        value: [createTouch(scroll, { clientX: 100, clientY: 96 })],
        configurable: true,
      });
      scroll.dispatchEvent(nonCancelableMove);

      const drawerAxisMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 140, clientY: 96 })],
      });
      expect(drawerAxisMoveDispatched).toBe(true);

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 140, clientY: 96 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('keeps tracking the finger when a claimed drag returns inside the slop', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 100 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 120, clientY: 100 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 150, clientY: 100 })],
      });
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('30px');

      const inSlopMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 103, clientY: 100 })],
      });
      expect(inSlopMoveDispatched).toBe(false);
      expect(
        Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-x')),
      ).toBeLessThan(0);

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 103, clientY: 100 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('keeps driving a claimed drag through a non-cancelable touchmove', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 100, clientY: 100 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 150, clientY: 100 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 200, clientY: 100 })],
      });
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('50px');

      const nonCancelableMove = new Event('touchmove', { bubbles: true, cancelable: false });
      Object.defineProperty(nonCancelableMove, 'touches', {
        value: [createTouch(scroll, { clientX: 250, clientY: 100 })],
        configurable: true,
      });
      scroll.dispatchEvent(nonCancelableMove);

      expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('100px');

      const laterMoveDispatched = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 300, clientY: 100 })],
      });
      expect(laterMoveDispatched).toBe(false);
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('150px');

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 300, clientY: 100 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not lock vertical swipe after minor cross-axis jitter in down drawers', async () => {
    render(DrawerViewportHost, { mode: 'scroll-x', swipeDirection: 'down' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
    scroll.scrollLeft = 0;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 4, clientY: 3 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 4, clientY: 28 })],
      });
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('toggles data-swiping on the backdrop while swiping', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 8,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 8,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('cancels pointer drags and ignores compatibility touch pointer cancellation', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 20,
        pointerType: 'mouse',
      });
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.pointerCancel(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 20,
        pointerType: 'mouse',
      });
      expect(backdrop).not.toHaveAttribute('data-swiping');

      await fireEvent.pointerDown(viewport, { pointerId: 2, pointerType: 'touch' });
      await fireEvent.pointerCancel(viewport, { pointerId: 2, pointerType: 'touch' });
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('ignores touchstart when there is no active touch', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    await fireEvent.touchStart(screen.getByTestId('viewport'), { touches: [] });
    expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
  });

  it('uses regular horizontal dismissal when snap points are configured', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'basic',
      onOpenChange: handleOpenChange,
      snapPoints: ['100px', '200px'],
      swipeDirection: 'left',
      popupWidth: 200,
    });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 180,
        clientY: 10,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 179,
        clientY: 10,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 40,
        clientY: 10,
        pointerType: 'mouse',
      });
      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 40,
        clientY: 10,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('does not dismiss from a fast swipe that was never attributed to the snap point axis', async () => {
    const handleOpenChange = vi.fn();
    const handleSnapPointChange = vi.fn();

    vi.useFakeTimers();
    try {
      render(DrawerViewportHost, {
        mode: 'basic',
        onOpenChange: handleOpenChange,
        onSnapPointChange: handleSnapPointChange,
        snapPoints: ['200px', '100px'],
        swipeDirection: 'down',
        viewportHeight: 400,
        popupHeight: 300,
      });
      await tick();

      const viewport = screen.getByTestId('viewport');
      const popup = screen.getByTestId('popup');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => popup;

      try {
        firePointer.down(viewport, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 10,
          pointerType: 'mouse',
          timeStamp: 1000,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 120,
          clientY: 12,
          pointerType: 'mouse',
          timeStamp: 1050,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 200,
          clientY: 20,
          pointerType: 'mouse',
          timeStamp: 1100,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 240,
          clientY: 55,
          pointerType: 'mouse',
          timeStamp: 1120,
        });
        firePointer.up(viewport, {
          pointerId: 1,
          clientX: 240,
          clientY: 55,
          pointerType: 'mouse',
          timeStamp: 1130,
        });
        await flushMicrotasks();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }

      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(handleSnapPointChange).not.toHaveBeenCalledWith(null, expect.anything());
      expect(handleSnapPointChange).toHaveBeenCalledWith('100px', expect.anything());
      expect(popup).not.toHaveAttribute('data-ending-style');
      expect(popup).not.toHaveAttribute('data-swipe-dismiss');
    } finally {
      vi.useRealTimers();
    }
  });

  it('navigates snap points from a drag that was never attributed to the swipe axis', async () => {
    const handleOpenChange = vi.fn();
    const handleSnapPointChange = vi.fn();

    render(DrawerViewportHost, {
      mode: 'basic',
      onOpenChange: handleOpenChange,
      onSnapPointChange: handleSnapPointChange,
      snapPoints: ['100px', '200px'],
      swipeDirection: 'down',
      viewportHeight: 400,
      popupHeight: 300,
    });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 300,
        clientY: 300,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 280,
        clientY: 290,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 200,
        clientY: 220,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 140,
        clientY: 150,
        pointerType: 'mouse',
      });
      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 140,
        clientY: 150,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleSnapPointChange).toHaveBeenCalledWith('200px', expect.anything());
    expect(handleOpenChange).not.toHaveBeenCalled();
    expect(popup).not.toHaveAttribute('data-ending-style');
  });

  it('clears nested swipe state after an unattributed snap point gesture', async () => {
    render(DrawerViewportHost, {
      mode: 'nested-child-snap',
      viewportHeight: 400,
      popupHeight: 300,
    });
    await tick();

    const parentPopup = screen.getByTestId('parent-popup');
    const childPopup = screen.getByTestId('child-popup');
    const childViewport = screen.getByTestId('child-viewport');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => childPopup;

    try {
      await fireEvent.pointerDown(childViewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 100,
        clientY: 10,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(childViewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 120,
        clientY: 12,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(childViewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 200,
        clientY: 30,
        pointerType: 'mouse',
      });
      await tick();
      await flushMicrotasks();

      expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
      expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).not.toBe('0');

      await fireEvent.pointerUp(childViewport, {
        pointerId: 1,
        clientX: 200,
        clientY: 30,
        pointerType: 'mouse',
      });
      await tick();
      await flushMicrotasks();

      expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
      expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('clears nested swipe state after an attributed drag settles on a snap point', async () => {
    vi.useFakeTimers();
    try {
      render(DrawerViewportHost, {
        mode: 'nested-child-snap',
        viewportHeight: 400,
        popupHeight: 300,
      });
      await tick();

      const parentPopup = screen.getByTestId('parent-popup');
      const childPopup = screen.getByTestId('child-popup');
      const childViewport = screen.getByTestId('child-viewport');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => childPopup;

      try {
        firePointer.down(childViewport, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 10,
          pointerType: 'mouse',
          timeStamp: 1000,
        });
        firePointer.move(childViewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 24,
          pointerType: 'mouse',
          timeStamp: 1050,
        });
        firePointer.move(childViewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 48,
          pointerType: 'mouse',
          timeStamp: 1150,
        });
        await tick();
        await flushMicrotasks();

        expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
        expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).not.toBe('0');

        firePointer.move(childViewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 44,
          pointerType: 'mouse',
          timeStamp: 1250,
        });
        firePointer.up(childViewport, {
          pointerId: 1,
          clientX: 100,
          clientY: 44,
          pointerType: 'mouse',
          timeStamp: 1600,
        });
        await tick();
        await flushMicrotasks();

        expect(childPopup).not.toHaveAttribute('data-ending-style');
        expect(childPopup).not.toHaveAttribute('data-swipe-dismiss');
        expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
        expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not dismiss from an unattributed fast swipe with snapToSequentialPoints', async () => {
    const handleOpenChange = vi.fn();
    const handleSnapPointChange = vi.fn();

    vi.useFakeTimers();
    try {
      render(DrawerViewportHost, {
        mode: 'basic',
        onOpenChange: handleOpenChange,
        onSnapPointChange: handleSnapPointChange,
        snapPoints: ['100px', '200px'],
        snapToSequentialPoints: true,
        swipeDirection: 'down',
        viewportHeight: 400,
        popupHeight: 300,
      });
      await tick();

      const viewport = screen.getByTestId('viewport');
      const popup = screen.getByTestId('popup');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => popup;

      try {
        firePointer.down(viewport, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 10,
          pointerType: 'mouse',
          timeStamp: 1000,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 120,
          clientY: 12,
          pointerType: 'mouse',
          timeStamp: 1050,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 200,
          clientY: 20,
          pointerType: 'mouse',
          timeStamp: 1100,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 240,
          clientY: 55,
          pointerType: 'mouse',
          timeStamp: 1120,
        });
        firePointer.up(viewport, {
          pointerId: 1,
          clientX: 240,
          clientY: 55,
          pointerType: 'mouse',
          timeStamp: 1130,
        });
        await flushMicrotasks();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }

      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(handleSnapPointChange).not.toHaveBeenCalledWith(null, expect.anything());
      expect(handleSnapPointChange).toHaveBeenCalledWith('100px', expect.anything());
      expect(popup).not.toHaveAttribute('data-ending-style');
      expect(popup).not.toHaveAttribute('data-swipe-dismiss');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not start swipe dismissal when closing the snap point is canceled', async () => {
    const handleOpenChange = vi.fn();
    const handleSnapPointChange = vi.fn(
      (nextSnapPoint: DrawerSnapPoint | null, eventDetails: DrawerSnapPointChangeEventDetails) => {
        if (nextSnapPoint === null) {
          eventDetails.cancel();
        }
      },
    );

    vi.useFakeTimers();
    try {
      render(DrawerViewportHost, {
        mode: 'basic',
        defaultSnapPoint: '100px',
        onOpenChange: handleOpenChange,
        onSnapPointChange: handleSnapPointChange,
        snapPoints: ['100px', '200px'],
        snapToSequentialPoints: true,
        swipeDirection: 'down',
        viewportHeight: 400,
        popupHeight: 300,
      });
      await tick();

      const viewport = screen.getByTestId('viewport');
      const popup = screen.getByTestId('popup');
      const releaseAttributes: string[] = [];
      const observer = new MutationObserver((records) => {
        records.forEach((record) => {
          if (record.attributeName) {
            releaseAttributes.push(record.attributeName);
          }
        });
      });
      observer.observe(popup, {
        attributeFilter: ['data-ending-style', 'data-swipe-dismiss'],
        attributes: true,
      });

      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => popup;

      try {
        firePointer.down(viewport, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 10,
          pointerType: 'mouse',
          timeStamp: 1000,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 30,
          pointerType: 'mouse',
          timeStamp: 1050,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 80,
          pointerType: 'mouse',
          timeStamp: 1100,
        });
        firePointer.up(viewport, {
          pointerId: 1,
          clientX: 100,
          clientY: 100,
          pointerType: 'mouse',
          timeStamp: 1120,
        });
        await flushMicrotasks();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        observer.disconnect();
      }

      expect(handleSnapPointChange).toHaveBeenCalledWith(null, expect.anything());
      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(releaseAttributes).toEqual([]);
      expect(popup).not.toHaveAttribute('data-ending-style');
      expect(popup).not.toHaveAttribute('data-swipe-dismiss');
    } finally {
      vi.useRealTimers();
    }
  });

  it('settles on the nearest snap point when an unattributed drag ends past the last snap point', async () => {
    const handleOpenChange = vi.fn();
    const handleSnapPointChange = vi.fn();

    vi.useFakeTimers();
    try {
      render(DrawerViewportHost, {
        mode: 'basic',
        onOpenChange: handleOpenChange,
        onSnapPointChange: handleSnapPointChange,
        snapPoints: ['200px', '100px'],
        defaultSnapPoint: '100px',
        swipeDirection: 'down',
        viewportHeight: 400,
        popupHeight: 300,
      });
      await tick();

      const viewport = screen.getByTestId('viewport');
      const popup = screen.getByTestId('popup');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => popup;

      try {
        firePointer.down(viewport, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 100,
          pointerType: 'mouse',
          timeStamp: 1000,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 200,
          clientY: 120,
          pointerType: 'mouse',
          timeStamp: 1100,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 300,
          clientY: 170,
          pointerType: 'mouse',
          timeStamp: 1400,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 400,
          clientY: 190,
          pointerType: 'mouse',
          timeStamp: 1900,
        });
        firePointer.up(viewport, {
          pointerId: 1,
          clientX: 400,
          clientY: 190,
          pointerType: 'mouse',
          timeStamp: 1950,
        });
        await flushMicrotasks();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }

      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(handleSnapPointChange).not.toHaveBeenCalledWith(null, expect.anything());
      expect(handleSnapPointChange).toHaveBeenCalledWith('100px', expect.anything());
      expect(popup).not.toHaveAttribute('data-ending-style');
    } finally {
      vi.useRealTimers();
    }
  });

  it('settles on the nearest snap point when an unattributed drag ends past the last snap point with snapToSequentialPoints', async () => {
    const handleOpenChange = vi.fn();
    const handleSnapPointChange = vi.fn();

    vi.useFakeTimers();
    try {
      render(DrawerViewportHost, {
        mode: 'basic',
        onOpenChange: handleOpenChange,
        onSnapPointChange: handleSnapPointChange,
        snapPoints: ['200px', '100px'],
        defaultSnapPoint: '100px',
        snapToSequentialPoints: true,
        swipeDirection: 'down',
        viewportHeight: 400,
        popupHeight: 300,
      });
      await tick();

      const viewport = screen.getByTestId('viewport');
      const popup = screen.getByTestId('popup');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => popup;

      try {
        firePointer.down(viewport, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          clientX: 100,
          clientY: 100,
          pointerType: 'mouse',
          timeStamp: 1000,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 200,
          clientY: 120,
          pointerType: 'mouse',
          timeStamp: 1100,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 300,
          clientY: 170,
          pointerType: 'mouse',
          timeStamp: 1400,
        });
        firePointer.move(viewport, {
          buttons: 1,
          pointerId: 1,
          clientX: 400,
          clientY: 190,
          pointerType: 'mouse',
          timeStamp: 1900,
        });
        firePointer.up(viewport, {
          pointerId: 1,
          clientX: 400,
          clientY: 190,
          pointerType: 'mouse',
          timeStamp: 1950,
        });
        await flushMicrotasks();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }

      expect(handleOpenChange).not.toHaveBeenCalled();
      expect(handleSnapPointChange).not.toHaveBeenCalledWith(null, expect.anything());
      expect(handleSnapPointChange).toHaveBeenCalledWith('100px', expect.anything());
      expect(popup).not.toHaveAttribute('data-ending-style');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the resting snap point progress when a press never starts a swipe', async () => {
    render(DrawerViewportHost, {
      mode: 'with-content-text',
      snapPoints: ['100px', '200px'],
      swipeDirection: 'down',
      viewportHeight: 400,
      popupHeight: 300,
    });
    await tick();

    const backdrop = screen.getByTestId('backdrop');
    const content = screen.getByTestId('content');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => content;

    expect(backdrop.style.getPropertyValue('--drawer-swipe-progress')).toBe('1');

    try {
      await fireEvent.pointerDown(content, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 100,
        clientY: 100,
        pointerType: 'mouse',
      });
      await fireEvent.pointerUp(content, {
        pointerId: 1,
        clientX: 100,
        clientY: 100,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(backdrop.style.getPropertyValue('--drawer-swipe-progress')).toBe('1');
  });

  it('does not resolve snap points before the popup has a measurable height', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'basic',
      onOpenChange: handleOpenChange,
      snapPoints: ['100px', '200px'],
      swipeDirection: 'down',
      popupHeight: 0,
    });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 1,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 40,
        pointerType: 'mouse',
      });
      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 40,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).not.toHaveBeenCalled();
  });

  it('falls back to regular dismissal when all snap points are invalid', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'basic',
      onOpenChange: handleOpenChange,
      snapPoints: ['50%'],
      popupHeight: 200,
    });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 1,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 140,
        pointerType: 'mouse',
      });
      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 140,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('ends swipe drag when the primary mouse button is released mid-gesture', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 8,
        buttons: 1,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 12,
        buttons: 2,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
      expect(backdrop).not.toHaveAttribute('data-swiping');

      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 30,
        buttons: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('ignores swipe input until a popup is mounted', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'no-popup', onOpenChange: handleOpenChange });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => viewport;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 100,
        pointerType: 'mouse',
      });
      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 100,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).not.toHaveBeenCalled();
  });

  it('cleans up when the popup unmounts during an active swipe', async () => {
    const handleOpenChange = vi.fn();
    const { rerender } = render(DrawerViewportHost, {
      mode: 'toggle-popup',
      showPopup: true,
      onOpenChange: handleOpenChange,
    });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 20,
        pointerType: 'mouse',
      });
      expect(screen.getByTestId('backdrop')).toHaveAttribute('data-swiping', '');

      await rerender({ mode: 'toggle-popup', showPopup: false, onOpenChange: handleOpenChange });
      await tick();

      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 30,
        pointerType: 'mouse',
      });
      expect(screen.getByTestId('backdrop')).toHaveAttribute('data-swiping', '');

      await fireEvent.pointerUp(viewport, {
        pointerId: 1,
        clientX: 0,
        clientY: 30,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
    expect(handleOpenChange).not.toHaveBeenCalled();
  });

  it('does not start pointer swipes while a closed drawer remains mounted', async () => {
    const handleOpenChange = vi.fn();
    const originalElementFromPoint = document.elementFromPoint;

    try {
      render(DrawerViewportHost, { mode: 'prevent-unmount', onOpenChange: handleOpenChange });
      await tick();

      const viewport = screen.getByTestId('viewport');
      const popup = screen.getByTestId('popup');
      document.elementFromPoint = () => popup;

      screen.getByRole('button', { name: 'Close' }).click();
      await tick();
      await waitFor(() => {
        expect(popup).toHaveAttribute('data-closed', '');
      });
      handleOpenChange.mockClear();

      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 100,
        pointerType: 'mouse',
      });

      expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
      expect(handleOpenChange).not.toHaveBeenCalled();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('clears a selection whose endpoints are popup elements', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    const popup = screen.getByTestId('popup');
    const removeAllRanges = vi.fn();
    const selectionSpy = vi.spyOn(document, 'getSelection').mockReturnValue({
      anchorNode: popup,
      focusNode: popup,
      isCollapsed: false,
      removeAllRanges,
    } as unknown as Selection);
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(screen.getByTestId('viewport'), {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      expect(removeAllRanges).toHaveBeenCalledTimes(1);
    } finally {
      selectionSpy.mockRestore();
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('preserves an expanded touch selection whose focus endpoint is in the popup', async () => {
    render(DrawerViewportHost, { mode: 'outside-text' });
    await tick();

    const popup = screen.getByTestId('popup');
    const outside = screen.getByTestId('outside');
    const selectionSpy = vi.spyOn(document, 'getSelection').mockReturnValue({
      anchorNode: outside,
      focusNode: popup,
      isCollapsed: false,
      containsNode: () => false,
    } as unknown as Selection);
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 100 })],
      });
      await fireEvent.touchMove(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 140 })],
      });

      expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
    } finally {
      selectionSpy.mockRestore();
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('falls back to the viewport when a touch event has no element target', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;
    const touchStart = new Event('touchstart', { bubbles: true, cancelable: true });
    Object.defineProperty(touchStart, 'touches', {
      configurable: true,
      value: [createTouch(popup, { clientX: 0, clientY: 100 })],
    });
    // `composedPath()[0]` is `window` (not an Element) so `getTarget(event)` returns a non-Element
    // while Svelte 5 event delegation still routes the event to `viewport`.
    touchStart.composedPath = () => [window, popup, viewport];

    try {
      popup.dispatchEvent(touchStart);
      await flushMicrotasks();
      await fireEvent.touchMove(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 140 })],
      });
      expect(screen.getByTestId('backdrop')).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('ignores compatibility touch pointer gestures with real displacement', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'basic', onOpenChange: handleOpenChange });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;
    const pointerEvents = [
      ['pointerdown', 0, 1],
      ['pointermove', 1, 1],
      ['pointermove', 100, 1],
      ['pointerup', 100, 0],
      ['pointercancel', 100, 0],
    ] as const;

    try {
      for (const [type, clientY, buttons] of pointerEvents) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperties(event, {
          pointerType: { value: 'touch' },
          pointerId: { value: 1 },
          button: { value: 0 },
          buttons: { value: buttons },
          clientX: { value: 0 },
          clientY: { value: clientY },
        });
        viewport.dispatchEvent(event);
      }
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
    expect(handleOpenChange).not.toHaveBeenCalled();
  });

  it('publishes and clears swipe progress through Drawer.Provider', async () => {
    render(DrawerViewportHost, { mode: 'provider-progress', popupHeight: 100 });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const indent = screen.getByTestId('indent');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.pointerDown(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 1,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 40,
        pointerType: 'mouse',
      });
      await flushMicrotasks();
      expect(
        Number.parseFloat(indent.style.getPropertyValue('--drawer-swipe-progress')),
      ).toBeCloseTo(0.39);
      expect(indent.style.getPropertyValue('--drawer-height')).toBe('100px');

      await fireEvent.pointerMove(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
      expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('publishes resting snap progress before descendant layout effects', async () => {
    let snapPointPassiveEffectFlushed = false;
    let appliedBeforePassiveEffect: boolean | null = null;

    const props = {
      mode: 'phase-snap-progress' as const,
      snapPoint: '100px' as DrawerSnapPoint,
      viewportHeight: 200,
      popupHeight: 200,
      onLayoutEffect() {
        snapPointPassiveEffectFlushed = false;
      },
      onPassiveEffect(v: unknown) {
        if (v === '200px') {
          snapPointPassiveEffectFlushed = true;
        }
      },
    };

    const { rerender } = render(DrawerViewportHost, props);
    await tick();

    const backdrop = screen.getByTestId('backdrop');
    const originalSetProperty = backdrop.style.setProperty.bind(backdrop.style);
    const setPropertySpy = vi
      .spyOn(backdrop.style, 'setProperty')
      .mockImplementation((name, value, priority) => {
        if (
          name === '--drawer-swipe-progress' &&
          value === '0' &&
          appliedBeforePassiveEffect === null
        ) {
          appliedBeforePassiveEffect = !snapPointPassiveEffectFlushed;
        }
        originalSetProperty(name, value, priority);
      });

    try {
      await rerender({ ...props, snapPoint: '200px' });
      await tick();
      expect(appliedBeforePassiveEffect).toBe(true);
      expect(backdrop.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
    } finally {
      setPropertySpy.mockRestore();
    }
  });

  it('clears kept-mounted swipe state before descendant layout effects on reopen', async () => {
    let openPassiveEffectFlushed = false;
    let resetBeforePassiveEffect: boolean | null = null;

    const props = {
      mode: 'phase-reopen-reset' as const,
      open: false,
      onLayoutEffect() {
        openPassiveEffectFlushed = false;
      },
      onPassiveEffect(v: unknown) {
        if (v === true) {
          openPassiveEffectFlushed = true;
        }
      },
    };

    const { rerender } = render(DrawerViewportHost, props);
    await tick();

    const popup = screen.getByTestId('popup');
    popup.style.setProperty('--drawer-swipe-movement-y', '50px');
    popup.setAttribute('data-swipe-dismiss', '');
    const originalToggleAttribute = popup.toggleAttribute.bind(popup);
    const toggleAttributeSpy = vi
      .spyOn(popup, 'toggleAttribute')
      .mockImplementation((name, force) => {
        if (name === 'data-swipe-dismiss' && force === false && resetBeforePassiveEffect === null) {
          resetBeforePassiveEffect = !openPassiveEffectFlushed;
        }
        return originalToggleAttribute(name, force);
      });

    try {
      await rerender({ ...props, open: true });
      await tick();
      expect(resetBeforePassiveEffect).toBe(true);
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
      expect(popup).not.toHaveAttribute('data-swipe-dismiss');
    } finally {
      toggleAttributeSpy.mockRestore();
    }
  });

  it('clears nested progress before descendant layout effects when the child closes', async () => {
    let closePassiveEffectFlushed = false;
    let clearedBeforePassiveEffect: boolean | null = null;

    const props = {
      mode: 'phase-nested-close' as const,
      childOpen: true,
      onLayoutEffect() {
        closePassiveEffectFlushed = false;
      },
      onPassiveCleanup(v: unknown) {
        if (v === true) {
          closePassiveEffectFlushed = true;
        }
      },
    };

    const { rerender } = render(DrawerViewportHost, props);
    await tick();

    await fireEvent.click(screen.getByRole('button', { name: 'Set nested progress' }));
    await tick();
    expect(
      screen.getByTestId('parent-popup').style.getPropertyValue('--drawer-swipe-progress'),
    ).toBe('0.5');

    const parentPopup = screen.getByTestId('parent-popup');
    const originalSetProperty = parentPopup.style.setProperty.bind(parentPopup.style);
    const setPropertySpy = vi
      .spyOn(parentPopup.style, 'setProperty')
      .mockImplementation((name, value, priority) => {
        if (
          name === '--drawer-swipe-progress' &&
          value === '0' &&
          clearedBeforePassiveEffect === null
        ) {
          clearedBeforePassiveEffect = !closePassiveEffectFlushed;
        }
        originalSetProperty(name, value, priority);
      });

    try {
      await rerender({ ...props, childOpen: false });
      await tick();
      expect(clearedBeforePassiveEffect).toBe(true);
      expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
    } finally {
      setPropertySpy.mockRestore();
    }
  });

  it('clears provider and backdrop swipe state during layout teardown', async () => {
    let teardownPassiveEffectFlushed = false;
    let clearedBeforePassiveEffect: boolean | null = null;

    const props = {
      mode: 'phase-teardown' as const,
      showViewport: true,
      onLayoutEffect() {
        teardownPassiveEffectFlushed = false;
      },
      onPassiveCleanup() {
        teardownPassiveEffectFlushed = true;
      },
    };

    const { rerender } = render(DrawerViewportHost, props);
    await tick();

    await fireEvent.click(screen.getByRole('button', { name: 'Set provider state' }));
    await tick();

    const indent = screen.getByTestId('indent');
    const backdrop = screen.getByTestId('backdrop');
    backdrop.setAttribute('data-swiping', '');
    expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0.5');
    expect(indent.style.getPropertyValue('--drawer-height')).toBe('100px');

    const originalSetProperty = indent.style.setProperty.bind(indent.style);
    const setPropertySpy = vi
      .spyOn(indent.style, 'setProperty')
      .mockImplementation((name, value, priority) => {
        if (
          name === '--drawer-swipe-progress' &&
          value === '0' &&
          clearedBeforePassiveEffect === null
        ) {
          clearedBeforePassiveEffect = !teardownPassiveEffectFlushed;
        }
        originalSetProperty(name, value, priority);
      });

    try {
      await rerender({ ...props, showViewport: false });
      await tick();
      expect(clearedBeforePassiveEffect).toBe(true);
      expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
      expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      setPropertySpy.mockRestore();
    }
  });

  it('leaves pinch-zoom touchmove to the browser', async () => {
    render(DrawerViewportHost, { mode: 'basic' });
    await tick();

    const popup = screen.getByTestId('popup');
    await fireEvent.touchStart(popup, {
      touches: [createTouch(popup, { clientX: 0, clientY: 100 })],
    });
    const touchMove = new Event('touchmove', { bubbles: true, cancelable: true });
    Object.defineProperty(touchMove, 'touches', {
      configurable: true,
      value: [
        createTouch(popup, { clientX: 0, clientY: 80 }),
        createTouch(popup, { clientX: 20, clientY: 80 }),
      ],
    });

    expect(popup.dispatchEvent(touchMove)).toBe(true);
    await flushMicrotasks();
    expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
  });

  it('prevents page scrolling for a non-overflowing touch scroll container', async () => {
    render(DrawerViewportHost, { mode: 'non-overflow-scroll' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperties(scroll, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 200, writable: true },
    });
    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 100 })],
    });
    Object.defineProperty(scroll, 'scrollHeight', { configurable: true, value: 100 });
    const touchMove = createNativeTouchMove(scroll, { clientX: 0, clientY: 80 });

    expect(scroll.dispatchEvent(touchMove)).toBe(false);
    await flushMicrotasks();
    expect(touchMove.defaultPrevented).toBe(true);

    const nonCancelableMove = new Event('touchmove', { bubbles: true, cancelable: false });
    Object.defineProperty(nonCancelableMove, 'touches', {
      configurable: true,
      value: [createTouch(scroll, { clientX: 0, clientY: 60 })],
    });
    expect(scroll.dispatchEvent(nonCancelableMove)).toBe(true);
    await flushMicrotasks();
  });

  it('keeps a claimed scroll-edge swipe moving through non-cancelable events', async () => {
    const handleParentTouchMove = vi.fn();
    render(DrawerViewportHost, { mode: 'scroll-y', onTouchMove: handleParentTouchMove });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperties(scroll, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 300 },
    });
    scroll.scrollTop = 0;
    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 100 })],
    });
    await fireEvent.touchMove(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 120 })],
    });
    handleParentTouchMove.mockClear();

    const touchMove = new Event('touchmove', { bubbles: true, cancelable: false });
    Object.defineProperty(touchMove, 'touches', {
      configurable: true,
      value: [createTouch(scroll, { clientX: 0, clientY: 130 })],
    });
    expect(scroll.dispatchEvent(touchMove)).toBe(true);
    await flushMicrotasks();

    expect(handleParentTouchMove).not.toHaveBeenCalled();

    const cancelableMove = await fireEvent.touchMove(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 140 })],
    });
    expect(cancelableMove).toBe(false);
  });

  it('does not claim a stationary touch in overflowing content', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperties(scroll, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 300 },
    });
    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 100 })],
    });
    const touchMove = createNativeTouchMove(scroll, { clientX: 0, clientY: 100 });

    expect(scroll.dispatchEvent(touchMove)).toBe(true);
    await flushMicrotasks();
    expect(touchMove.defaultPrevented).toBe(false);
  });
});
