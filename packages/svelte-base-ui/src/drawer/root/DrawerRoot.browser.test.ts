import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import {
  firePointer,
  flushMicrotasks,
  setupSwipeTestEnv,
  simulateTimedDownSwipe,
  simulateTimedRightSwipe,
  simulateTimedSwipe,
  waitSingleFrame,
} from '../__fixtures__/pointerTestUtils.js';
import DrawerRootUpstreamHost from './__fixtures__/DrawerRootUpstreamHost.svelte';

function byTestId(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!el) {
    throw new Error(`Missing element [data-testid="${id}"]`);
  }
  return el;
}

function queryTestId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

describe('<Drawer.Root /> (browser)', () => {
  it('uses a size-based swipe threshold', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerRootUpstreamHost, { mode: 'size-threshold', onOpenChange: handleOpenChange });
    await tick();

    const viewport = byTestId('viewport');
    const popup = byTestId('popup');

    popup.style.width = '200px';
    await flushMicrotasks();

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      const startTime = 1000;
      const moveTime = 1100;
      const endTime = 1600;

      await simulateTimedRightSwipe(viewport, 100, 190, startTime, moveTime, endTime);
      expect(handleOpenChange).not.toHaveBeenCalled();

      await simulateTimedRightSwipe(
        viewport,
        100,
        220,
        startTime + 1000,
        moveTime + 1000,
        endTime + 1000,
      );
      expect(handleOpenChange).toHaveBeenCalledWith(false, expect.anything());
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('clears swipe-dismiss styles when swipe close is canceled', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'canceled-swipe' });
      await tick();

      const viewport = byTestId('viewport');
      const popup = byTestId('popup');
      const backdrop = byTestId('backdrop');

      Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });
      env.pointAt(popup);

      await simulateTimedDownSwipe(viewport, 100, 250, 1000, 1010, 1040);
      await tick();

      expect(popup.hasAttribute('data-swipe-dismiss')).toBe(false);
      expect(backdrop.hasAttribute('data-swipe-dismiss')).toBe(false);
      expect(popup.hasAttribute('data-ending-style')).toBe(false);
      expect(backdrop.hasAttribute('data-swiping')).toBe(false);
      expect(popup.getAttribute('data-open')).toBe('');
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
    } finally {
      env.cleanup();
    }
  });

  it('does not dismiss a controlled drawer via swipe when open is always true', async () => {
    const handleOpenChange = vi.fn();
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'controlled-always-open',
        onOpenChange: handleOpenChange,
      });
      await tick();

      const viewport = byTestId('viewport');
      const popup = byTestId('popup');
      const backdrop = byTestId('backdrop');

      Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });
      env.pointAt(popup);

      await simulateTimedDownSwipe(viewport, 100, 250, 1000, 1010, 1040);

      expect(handleOpenChange).toHaveBeenCalledWith(false, expect.anything());

      await waitSingleFrame();
      await tick();

      expect(popup.hasAttribute('data-swipe-dismiss')).toBe(false);
      expect(backdrop.hasAttribute('data-swipe-dismiss')).toBe(false);
      expect(popup.hasAttribute('data-ending-style')).toBe(false);
      expect(popup.getAttribute('data-open')).toBe('');
    } finally {
      env.cleanup();
    }
  });

  it('does not restore snap point when a controlled swipe close is accepted by the parent', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'controlled-swipe-snap' });
      await tick();

      const viewport = byTestId('viewport');
      const popup = byTestId('popup');
      env.pointAt(popup);

      await simulateTimedDownSwipe(viewport, 100, 260, 1000, 1010, 1040);
      await tick();
      expect(byTestId('active-snap').textContent).toBe('100px');
    } finally {
      env.cleanup();
    }
  });

  it('restores snap point and swipe offsets when swipe close is canceled', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'canceled-swipe-snap' });
      await tick();

      const viewport = byTestId('viewport');
      const popup = byTestId('popup');
      env.pointAt(popup);

      await simulateTimedDownSwipe(viewport, 100, 260, 1000, 1010, 1040);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('100px');
      expect(popup.getAttribute('data-open')).toBe('');
      expect(popup.hasAttribute('data-swipe-dismiss')).toBe(false);
      expect(popup.hasAttribute('data-ending-style')).toBe(false);
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
    } finally {
      env.cleanup();
    }
  });

  it('damps active snap point overshoot after the swipe direction is established', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'snap-overshoot' });
      await tick();

      const viewport = byTestId('viewport');
      const popup = byTestId('popup');
      env.pointAt(popup);

      firePointer.down(viewport, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 100,
        clientY: 200,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      firePointer.move(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 100,
        clientY: 200,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      firePointer.move(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 100,
        clientY: 100,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      firePointer.move(viewport, {
        buttons: 1,
        pointerId: 1,
        clientX: 100,
        clientY: 50,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      expect(popup.style.transform).toBe('');
      expect(
        Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-y')),
      ).toBeCloseTo(-Math.sqrt(150));
    } finally {
      env.cleanup();
    }
  });

  it('allows dragging past a snap point when snapToSequentialPoints is enabled', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'snap-sequential-skip' });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedDownSwipe(viewport, 500, 50, 1000, 1010, 1040);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('1');
    } finally {
      env.cleanup();
    }
  });

  it.each([false, true])(
    'advances on a short flick with a trailing stationary sample: %s',
    async (phantom) => {
      const env = setupSwipeTestEnv();

      try {
        render(DrawerRootUpstreamHost, { mode: 'snap-sequential-skip' });
        await tick();

        const viewport = byTestId('viewport');
        env.pointAt(byTestId('popup'));

        await simulateTimedSwipe(viewport, [
          { type: 'down', x: 100, y: 500, time: 992 },
          { type: 'move', x: 100, y: 500, time: 1000 },
          { type: 'move', x: 100, y: 488, time: 1016 },
          { type: 'move', x: 100, y: 476, time: 1032 },
          { type: 'move', x: 100, y: 464, time: 1048 },
          ...(phantom ? [{ type: 'move' as const, x: 100, y: 463.5, time: 1064 }] : []),
          { type: 'up', x: 100, y: phantom ? 463.5 : 464, time: phantom ? 1072 : 1056 },
        ]);
        await tick();

        expect(byTestId('active-snap').textContent).toBe('300px');
      } finally {
        env.cleanup();
      }
    },
  );

  it('stays on the current snap point after repeated stationary samples', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'snap-sequential-skip' });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 500, time: 992 },
        { type: 'move', x: 100, y: 500, time: 1000 },
        { type: 'move', x: 100, y: 460, time: 1016 },
        { type: 'move', x: 100, y: 460, time: 1032 },
        { type: 'move', x: 100, y: 460, time: 1048 },
        { type: 'move', x: 100, y: 460, time: 1064 },
        { type: 'up', x: 100, y: 460, time: 1072 },
      ]);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('100px');
    } finally {
      env.cleanup();
    }
  });

  it('advances to the next snap point on fast flicks when snapToSequentialPoints is enabled', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'snap-sequential-skip' });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedDownSwipe(viewport, 500, 460, 2000, 2010, 2050);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('300px');
    } finally {
      env.cleanup();
    }
  });

  it('keeps the drawer open on low-velocity swipes near a snap point', async () => {
    const handleOpenChange = vi.fn();
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'snap-swipe', onOpenChange: handleOpenChange });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedDownSwipe(viewport, 100, 120, 1000, 1005, 1035, 1015);
      await tick();

      expect(handleOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
      expect(byTestId('active-snap').textContent).toBe('100px');
    } finally {
      env.cleanup();
    }
  });

  it('keeps the drawer open when the release velocity reverses during an upward swipe', async () => {
    const handleOpenChange = vi.fn();
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'snap-swipe', onOpenChange: handleOpenChange });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 300, time: 1000 },
        { type: 'move', x: 100, y: 299, time: 1003 },
        { type: 'move', x: 100, y: 120, time: 1010 },
        { type: 'move', x: 100, y: 140, time: 1015 },
        { type: 'up', x: 100, y: 140, time: 1025 },
      ]);
      await tick();

      expect(handleOpenChange).not.toHaveBeenCalledWith(false, expect.anything());
    } finally {
      env.cleanup();
    }
  });

  it('chooses the nearest sequential snap point on a slow drag', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '100px',
        snapToSequentialPoints: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 500, time: 1000 },
        { type: 'move', x: 100, y: 499, time: 1010 },
        { type: 'move', x: 100, y: 350, time: 2010 },
        { type: 'up', x: 100, y: 350, time: 2011 },
      ]);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('300px');
    } finally {
      env.cleanup();
    }
  });

  it('advances a sequential snap point toward dismissal', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: 1,
        snapToSequentialPoints: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 140, time: 1020 },
        { type: 'up', x: 100, y: 140, time: 1021 },
      ]);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('300px');
    } finally {
      env.cleanup();
    }
  });

  it('dismisses past the final sequential snap point', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '100px',
        snapToSequentialPoints: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 160, time: 1020 },
        { type: 'up', x: 100, y: 160, time: 1021 },
      ]);
      await tick();

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      env.cleanup();
    }
  });

  it('dismisses when a slow snap-point drag ends closer to closed', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '100px',
        snapToSequentialPoints: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 180, time: 2010 },
        { type: 'up', x: 100, y: 180, time: 2011 },
      ]);
      await tick();

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      env.cleanup();
    }
  });

  it('dismisses from upward snap points using upward velocity', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '100px',
        swipeDirection: 'up',
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 500, time: 1000 },
        { type: 'move', x: 100, y: 499, time: 1010 },
        { type: 'move', x: 100, y: 420, time: 1020 },
        { type: 'up', x: 100, y: 420, time: 1021 },
      ]);
      await tick();

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      env.cleanup();
    }
  });

  it('opens from a controlled null snap point', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: null,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 99, time: 1010 },
        { type: 'move', x: 100, y: 60, time: 1020 },
        { type: 'up', x: 100, y: 60, time: 1021 },
      ]);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('1');
    } finally {
      env.cleanup();
    }
  });

  it('dismisses from a controlled null snap point', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: null,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 160, time: 1020 },
        { type: 'up', x: 100, y: 160, time: 1021 },
      ]);
      await tick();

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      env.cleanup();
    }
  });

  it('keeps the first sequential snap point on a fast opening flick', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: 1,
        snapToSequentialPoints: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 99, time: 1010 },
        { type: 'move', x: 100, y: 40, time: 1020 },
        { type: 'up', x: 100, y: 40, time: 1021 },
      ]);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('1');
    } finally {
      env.cleanup();
    }
  });

  it('keeps the current snap point after a sub-threshold drag', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '300px',
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 105, time: 2010 },
        { type: 'up', x: 100, y: 105, time: 2011 },
      ]);
      await tick();

      expect(byTestId('active-snap').textContent).toBe('300px');
    } finally {
      env.cleanup();
    }
  });

  it('dismisses a non-sequential snap point when closed is nearest', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '100px',
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 180, time: 2010 },
        { type: 'up', x: 100, y: 180, time: 2011 },
      ]);
      await tick();

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      env.cleanup();
    }
  });

  it('finishes a controlled accepted dismissal while kept mounted', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '100px',
        keepMounted: true,
        snapToSequentialPoints: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 160, time: 1020 },
        { type: 'up', x: 100, y: 160, time: 1021 },
      ]);
      await waitSingleFrame();
      await tick();

      expect(byTestId('popup').getAttribute('data-closed')).toBe('');
    } finally {
      env.cleanup();
    }
  });

  it('restores a snap point when a controlled parent rejects dismissal', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, {
        mode: 'snap-gesture',
        initialSnapPoint: '300px',
        rejectClose: true,
      });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 160, time: 1020 },
        { type: 'up', x: 100, y: 160, time: 1021 },
      ]);
      await waitSingleFrame();
      await tick();

      expect(byTestId('active-snap').textContent).toBe('300px');
      expect(byTestId('popup').getAttribute('data-open')).toBe('');
    } finally {
      env.cleanup();
    }
  });

  it('closes an uncontrolled drawer after a slow long drag', async () => {
    const env = setupSwipeTestEnv();

    try {
      render(DrawerRootUpstreamHost, { mode: 'uncontrolled-slow' });
      await tick();

      const viewport = byTestId('viewport');
      env.pointAt(byTestId('popup'));

      await simulateTimedSwipe(viewport, [
        { type: 'down', x: 100, y: 100, time: 1000 },
        { type: 'move', x: 100, y: 101, time: 1010 },
        { type: 'move', x: 100, y: 250, time: 2010 },
        { type: 'up', x: 100, y: 250, time: 2011 },
      ]);
      await tick();

      await expect.poll(() => queryTestId('popup')).toBe(null);
    } finally {
      env.cleanup();
    }
  });
});
