import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { Drawer } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import { firePointer, flushMicrotasks } from '../__fixtures__/pointerTestUtils.js';
import DrawerViewportWrapper from './__fixtures__/DrawerViewportWrapper.svelte';
import DrawerViewportHost from './__fixtures__/DrawerViewportHost.svelte';
import DrawerViewportV110Host from './__fixtures__/DrawerViewportV110Host.svelte';

function setHeight(element: HTMLElement, height: number) {
  Object.defineProperty(element, 'offsetHeight', { value: height, configurable: true });
}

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

describe('<Drawer.Viewport />', () => {
  describeConformance(Drawer.Viewport, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: DrawerViewportWrapper,
    skipHydration: true,
  }));

  it('registers the non-passive document touchmove listener only while open', async () => {
    const activeListeners = new Set<EventListenerOrEventListenerObject>();
    const addSpy = vi
      .spyOn(document, 'addEventListener')
      .mockImplementation(function addEventListener(this: Document, type, listener, options) {
        if (type === 'touchmove' && typeof options === 'object' && options.passive === false) {
          activeListeners.add(listener);
        }
        return EventTarget.prototype.addEventListener.call(this, type, listener, options);
      });
    const removeSpy = vi
      .spyOn(document, 'removeEventListener')
      .mockImplementation(function removeEventListener(this: Document, type, listener, options) {
        if (type === 'touchmove') {
          activeListeners.delete(listener);
        }
        return EventTarget.prototype.removeEventListener.call(this, type, listener, options);
      });

    try {
      const { rerender } = render(DrawerViewportHost, {
        mode: 'basic',
        open: false,
        keepMounted: true,
      });
      await tick();
      expect(activeListeners.size).toBe(0);

      await rerender({ mode: 'basic', open: true, keepMounted: true });
      await tick();
      expect(activeListeners.size).toBe(1);

      await rerender({ mode: 'basic', open: false, keepMounted: true });
      await tick();
      expect(activeListeners.size).toBe(0);
    } finally {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });

  it('clears text selection on swipe start', async () => {
    render(DrawerViewportHost, { mode: 'with-content-text' });
    await tick();

    const text = screen.getByTestId('text');
    expect(text.firstChild).toBeTruthy();

    const selection = window.getSelection();
    expect(selection).not.toBeNull();
    if (!selection || !text.firstChild) {
      return;
    }

    const range = document.createRange();
    range.setStart(text.firstChild, 0);
    range.setEnd(text.firstChild, 5);
    selection.removeAllRanges();
    selection.addRange(range);
    expect(selection.isCollapsed).toBe(false);

    const popup = screen.getByTestId('popup');
    const viewport = screen.getByTestId('viewport');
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
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(selection.rangeCount).toBe(0);
  });

  it('preserves text selection outside the popup when a swipe starts', async () => {
    render(DrawerViewportHost, { mode: 'outside-text' });
    await tick();

    const outsideText = screen.getByTestId('outside-text');
    const textNode = outsideText.firstChild;
    const selection = window.getSelection();
    expect(textNode).not.toBeNull();
    expect(selection).not.toBeNull();
    if (!textNode || !selection) {
      return;
    }

    const range = document.createRange();
    range.setStart(textNode, 0);
    range.setEnd(textNode, 7);
    selection.removeAllRanges();
    selection.addRange(range);

    const popup = screen.getByTestId('popup');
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
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(selection.rangeCount).toBe(1);
    expect(selection.toString()).toBe('Outside');
  });

  it('does not clear text selection on touch swipe start', async () => {
    render(DrawerViewportHost, { mode: 'with-content-text' });
    await tick();

    const text = screen.getByTestId('text');
    const selection = window.getSelection();
    expect(selection).not.toBeNull();
    if (!selection || !text.firstChild) {
      return;
    }

    const range = document.createRange();
    range.setStart(text.firstChild, 0);
    range.setEnd(text.firstChild, 5);
    selection.removeAllRanges();
    selection.addRange(range);
    expect(selection.isCollapsed).toBe(false);

    const popup = screen.getByTestId('popup');
    const viewport = screen.getByTestId('viewport');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(viewport, {
        touches: [createTouch(viewport, { clientX: 0, clientY: 0 })],
      });
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(selection.rangeCount).toBe(1);
  });

  it('starts touch swipes from interactive elements', async () => {
    render(DrawerViewportHost, { mode: 'button' });
    await tick();

    const button = screen.getByTestId('button');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => button;

    try {
      await fireEvent.touchStart(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('uses shadow-root hit testing for touch swipe targets', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const originalDocumentElementFromPoint = document.elementFromPoint;
    const originalShadowElementFromPoint = shadowRoot.elementFromPoint;

    try {
      render(DrawerViewportHost, { mode: 'shadow-hit', container: shadowRoot });
      await tick();

      const target = shadowRoot.querySelector<HTMLElement>('[data-testid="target"]');
      const ignored = shadowRoot.querySelector<HTMLElement>('[data-testid="ignored"]');
      const backdrop = shadowRoot.querySelector<HTMLElement>('[data-testid="backdrop"]');
      expect(target).not.toBeNull();
      expect(ignored).not.toBeNull();
      expect(backdrop).not.toBeNull();
      if (!target || !ignored || !backdrop) {
        return;
      }

      document.elementFromPoint = () => target;
      shadowRoot.elementFromPoint = () => ignored;

      await fireEvent.touchStart(ignored, {
        touches: [createTouch(ignored, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();
      expect(backdrop).not.toHaveAttribute('data-swiping');

      await fireEvent.touchEnd(ignored, {
        changedTouches: [createTouch(ignored, { clientX: 0, clientY: 0 })],
      });
      shadowRoot.elementFromPoint = () => target;

      await fireEvent.touchStart(target, {
        touches: [createTouch(target, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();
      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalDocumentElementFromPoint;
      shadowRoot.elementFromPoint = originalShadowElementFromPoint;
      host.remove();
    }
  });

  it('clears the backdrop data-swiping attribute when the drawer unmounts mid-swipe', async () => {
    const { unmount } = render(DrawerViewportHost, { mode: 'button' });
    await tick();

    const button = screen.getByTestId('button');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => button;

    try {
      await fireEvent.touchStart(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();
      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    unmount();
    await tick();

    expect(backdrop).not.toHaveAttribute('data-swiping');
  });

  it('uses the event target for non-keyboard touch scroll arbitration', async () => {
    render(DrawerViewportHost, { mode: 'two-scrollers' });
    await tick();

    const button = screen.getByTestId('button');
    const scroll = screen.getByTestId('scroll');
    const otherScroll = screen.getByTestId('other-scroll');
    const backdrop = screen.getByTestId('backdrop');

    Object.defineProperty(scroll, 'scrollHeight', { value: 160, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;
    Object.defineProperty(otherScroll, 'scrollHeight', { value: 160, configurable: true });
    Object.defineProperty(otherScroll, 'clientHeight', { value: 40, configurable: true });
    otherScroll.scrollTop = 40;

    const originalElementFromPoint = document.elementFromPoint;
    let hitTestCount = 0;
    document.elementFromPoint = () => {
      hitTestCount += 1;
      return hitTestCount === 1 ? otherScroll : button;
    };

    try {
      await fireEvent.touchStart(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 40 })],
      });
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('scrolls instead of swiping when a touch drag starts on an SVG inside scrolled content', async () => {
    render(DrawerViewportHost, { mode: 'svg-scroll' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const rect = screen.getByTestId('rect');
    const backdrop = screen.getByTestId('backdrop');

    Object.defineProperty(scroll, 'scrollHeight', { value: 160, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 40;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => rect;

    try {
      await fireEvent.touchStart(rect, {
        touches: [createTouch(rect, { clientX: 0, clientY: 0 })],
      });
      const prevented = !(await fireEvent.touchMove(rect, {
        touches: [createTouch(rect, { clientX: 0, clientY: 40 })],
      }));
      await flushMicrotasks();

      expect(prevented).toBe(false);
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not start a mouse drag swipe from an SVG inside scrollable content', async () => {
    render(DrawerViewportHost, { mode: 'svg-scroll' });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const scroll = screen.getByTestId('scroll');
    const rect = screen.getByTestId('rect');
    const backdrop = screen.getByTestId('backdrop');

    Object.defineProperty(scroll, 'scrollHeight', { value: 160, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => rect;

    try {
      await fireEvent.pointerDown(rect, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 40,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('dismisses with a touch swipe down that starts on an SVG inside a top-edge scroll container', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'svg-scroll', onOpenChange: handleOpenChange });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const rect = screen.getByTestId('rect');
    const backdrop = screen.getByTestId('backdrop');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollHeight', { value: 160, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;
    Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => rect;

    try {
      await fireEvent.touchStart(rect, {
        touches: [createTouch(rect, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(rect, {
        touches: [createTouch(rect, { clientX: 0, clientY: 140 })],
      });
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.touchEnd(rect, {
        changedTouches: [createTouch(rect, { clientX: 0, clientY: 140 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it('allows clicks on non-interactive elements without data-base-ui-swipe-ignore', async () => {
    const handleClick = vi.fn();
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'non-interactive-click',
      onClick: handleClick,
      onOpenChange: handleOpenChange,
    });
    await tick();

    const target = screen.getByTestId('target');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => target;

    try {
      await fireEvent.touchStart(target, {
        touches: [createTouch(target, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.pointerDown(target, { pointerType: 'touch' });
      await fireEvent.touchEnd(target, {
        changedTouches: [createTouch(target, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.click(target, { detail: 1 });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleClick).toHaveBeenCalledTimes(1);
    expect(handleOpenChange).not.toHaveBeenCalled();
    expect(backdrop).not.toHaveAttribute('data-swiping');
  });

  it('does not start touch swipes from elements with data-base-ui-swipe-ignore', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'swipe-ignore', onOpenChange: handleOpenChange });
    await tick();

    const target = screen.getByTestId('target');
    const backdrop = screen.getByTestId('backdrop');

    await fireEvent.touchStart(target, {
      touches: [createTouch(target, { clientX: 0, clientY: 0 })],
    });
    await fireEvent.touchMove(target, {
      touches: [createTouch(target, { clientX: 0, clientY: 40 })],
    });
    await fireEvent.touchEnd(target, {
      changedTouches: [createTouch(target, { clientX: 0, clientY: 40 })],
    });
    await flushMicrotasks();

    expect(backdrop).not.toHaveAttribute('data-swiping');
    expect(handleOpenChange).not.toHaveBeenCalled();
  });

  describe('data-base-ui-swipe-ignore axis values', () => {
    type Point = { clientX: number; clientY: number };

    async function swipe(target: HTMLElement, points: Point[]) {
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => target;

      try {
        await fireEvent.touchStart(target, {
          touches: [createTouch(target, { clientX: 100, clientY: 100 })],
        });
        const results: boolean[] = [];
        for (const point of points) {
          results.push(
            await fireEvent.touchMove(target, { touches: [createTouch(target, point)] }),
          );
        }
        return results;
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    }

    async function endSwipe(target: HTMLElement, point: Point) {
      await fireEvent.touchEnd(target, { changedTouches: [createTouch(target, point)] });
    }

    it.each([
      ['down', 'y', { clientX: 100, clientY: 140 }],
      ['right', 'x', { clientX: 140, clientY: 100 }],
    ] as const)(
      'ignores %s touch swipes from elements with the drawer axis value "%s"',
      async (swipeDirection, axis, end) => {
        const handleOpenChange = vi.fn();
        render(DrawerViewportHost, {
          mode: 'axis-ignore',
          swipeDirection,
          axisIgnore: axis,
          onOpenChange: handleOpenChange,
        });
        await tick();

        const target = screen.getByTestId('target');
        expect(await swipe(target, [end])).toEqual([true]);
        expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');

        await endSwipe(target, end);
        await flushMicrotasks();

        expect(handleOpenChange).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['down', 'x', { clientX: 103, clientY: 101 }, { clientX: 140, clientY: 104 }],
      ['right', 'y', { clientX: 101, clientY: 103 }, { clientX: 104, clientY: 140 }],
    ] as const)(
      'hands cross-axis drags in %s drawers to elements with the value "%s"',
      async (swipeDirection, axis, ambiguous, crossAxis) => {
        const handleOpenChange = vi.fn();
        render(DrawerViewportHost, {
          mode: 'axis-ignore',
          swipeDirection,
          axisIgnore: axis,
          onOpenChange: handleOpenChange,
        });
        await tick();

        const target = screen.getByTestId('target');
        const popup = screen.getByTestId('popup');
        const handleTargetTouchMove = vi.fn();
        target.addEventListener('touchmove', handleTargetTouchMove);
        expect(await swipe(target, [ambiguous, crossAxis])).toEqual([true, true]);
        expect(handleTargetTouchMove).toHaveBeenCalledTimes(2);
        expect(popup.style.getPropertyValue('--drawer-swipe-movement-x')).toBe('0px');
        expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');

        await endSwipe(target, crossAxis);
        await flushMicrotasks();

        expect(handleOpenChange).not.toHaveBeenCalled();
      },
    );

    it.each(['marked', 'scrollable'] as const)(
      'does not swipe or settle snap points while a %s cross-axis target handles the drag',
      async (kind) => {
        const handleSnapPointChange = vi.fn();
        render(DrawerViewportHost, {
          mode: 'axis-cross-snap',
          crossAxisKind: kind,
          onSnapPointChange: handleSnapPointChange,
        });
        await tick();

        const target = screen.getByTestId('target');
        if (kind === 'scrollable') {
          Object.defineProperty(target, 'scrollWidth', { value: 400, configurable: true });
          Object.defineProperty(target, 'clientWidth', { value: 100, configurable: true });
        }

        const crossAxis = { clientX: 140, clientY: 104 };
        expect(await swipe(target, [{ clientX: 103, clientY: 101 }, crossAxis])).toEqual([
          true,
          true,
        ]);
        expect(screen.getByTestId('backdrop')).not.toHaveAttribute('data-swiping');
        expect(screen.getByTestId('popup')).not.toHaveAttribute('data-swiping');

        await endSwipe(target, crossAxis);
        await flushMicrotasks();

        expect(handleSnapPointChange).not.toHaveBeenCalled();
      },
    );

    it.each([
      [
        'down',
        'x',
        [
          { clientX: 101, clientY: 103 },
          { clientX: 102, clientY: 140 },
          { clientX: 102, clientY: 200 },
        ],
      ],
      [
        'right',
        'y',
        [
          { clientX: 103, clientY: 101 },
          { clientX: 140, clientY: 102 },
          { clientX: 200, clientY: 102 },
        ],
      ],
    ] as const)(
      'still swipes %s drawers from elements with the cross-axis value "%s"',
      async (swipeDirection, axis, points) => {
        const handleOpenChange = vi.fn();
        render(DrawerViewportHost, {
          mode: 'axis-ignore',
          swipeDirection,
          axisIgnore: axis,
          onOpenChange: handleOpenChange,
        });
        await tick();

        const target = screen.getByTestId('target');
        expect(await swipe(target, [...points])).toEqual([true, false, false]);

        await endSwipe(target, points[2]);
        await flushMicrotasks();

        expect(handleOpenChange).toHaveBeenCalledTimes(1);
        expect(handleOpenChange.mock.calls[0]![0]).toBe(false);
        expect(handleOpenChange.mock.calls[0]![1].reason).toBe('swipe');
      },
    );

    it('keeps an ancestor that ignores all directions in effect over a nested axis value', async () => {
      const handleOpenChange = vi.fn();
      render(DrawerViewportHost, { mode: 'axis-nested-ignore', onOpenChange: handleOpenChange });
      await tick();

      const target = screen.getByTestId('target');
      const end = { clientX: 100, clientY: 140 };
      expect(await swipe(target, [end])).toEqual([true]);

      await endSwipe(target, end);
      await flushMicrotasks();

      expect(handleOpenChange).not.toHaveBeenCalled();
    });
  });

  it('does not prevent native touch scrolling in portaled descendants', async () => {
    const portalContainer = document.createElement('div');
    document.body.append(portalContainer);

    try {
      render(DrawerViewportHost, { mode: 'portaled-descendant', container: portalContainer });
      await tick();

      const portaledPopup = screen.getByTestId('portaled-popup');
      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = () => portaledPopup;

      try {
        await fireEvent.touchStart(portaledPopup, {
          touches: [createTouch(portaledPopup, { clientX: 0, clientY: 0 })],
        });

        const touchMove = createNativeTouchMove(portaledPopup, { clientX: 0, clientY: 40 });
        portaledPopup.dispatchEvent(touchMove);

        expect(touchMove.defaultPrevented).toBe(false);
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    } finally {
      portalContainer.remove();
    }
  });

  it('still allows touch swipes from elements with legacy data-swipe-ignore', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'legacy-swipe-ignore', onOpenChange: handleOpenChange });
    await tick();

    const target = screen.getByTestId('target');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => target;

    try {
      await fireEvent.touchStart(target, {
        touches: [createTouch(target, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(target, {
        touches: [createTouch(target, { clientX: 0, clientY: 40 })],
      });
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.touchEnd(target, {
        changedTouches: [createTouch(target, { clientX: 0, clientY: 80 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
    expect(handleOpenChange).not.toHaveBeenCalled();
  });

  it('does not start non-touch swipes from Drawer.Content', async () => {
    render(DrawerViewportHost, { mode: 'drawer-content-target' });
    await tick();

    const target = screen.getByTestId('target');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => target;

    try {
      await fireEvent.pointerDown(target, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not jump when touch starts outside the popup and then enters it', async () => {
    render(DrawerViewportHost, { mode: 'drawer-content-target' });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = (_x, y) => (y < 100 ? viewport : popup);

    try {
      await fireEvent.touchStart(viewport, {
        touches: [createTouch(viewport, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(viewport, {
        touches: [createTouch(viewport, { clientX: 0, clientY: 120 })],
      });
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');
      expect(Number.parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-y'))).toBe(0);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('dismisses when touch starts outside the popup, then continues swiping down inside it', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, { mode: 'drawer-content-target', onOpenChange: handleOpenChange });
    await tick();

    const viewport = screen.getByTestId('viewport');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = (_x, y) => (y < 100 ? viewport : popup);

    try {
      await fireEvent.touchStart(viewport, {
        touches: [createTouch(viewport, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(viewport, {
        touches: [createTouch(viewport, { clientX: 0, clientY: 120 })],
      });
      await fireEvent.touchMove(viewport, {
        touches: [createTouch(viewport, { clientX: 0, clientY: 170 })],
      });
      await fireEvent.touchEnd(viewport, {
        changedTouches: [createTouch(viewport, { clientX: 0, clientY: 170 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it('treats pen interactions on Drawer.Content as non-touch swipes', async () => {
    render(DrawerViewportHost, { mode: 'drawer-content-button' });
    await tick();

    const button = screen.getByTestId('button');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => button;

    try {
      const pointerDownEvent = new Event('pointerdown', {
        bubbles: true,
        cancelable: true,
      }) as PointerEvent;
      Object.defineProperties(pointerDownEvent, {
        button: { value: 0 },
        buttons: { value: 1 },
        pointerId: { value: 1 },
        pointerType: { value: 'pen' },
        clientX: { value: 0 },
        clientY: { value: 0 },
      });

      await fireEvent(button, pointerDownEvent);
      await fireEvent.touchStart(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();

      expect(backdrop).not.toHaveAttribute('data-swiping');

      const prevented = await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 10 })],
      });
      expect(prevented).toBe(true);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not mark nested drawers as swiping until movement passes the threshold', async () => {
    render(DrawerViewportHost, { mode: 'nested-child-button' });
    await tick();

    const parentPopup = screen.getByTestId('parent-popup');
    const childPopup = screen.getByTestId('child-popup');
    const parentViewport = screen.getByTestId('parent-viewport');
    const childViewport = screen.getByTestId('child-viewport');
    const button = screen.getByTestId('child-button');
    Object.defineProperty(childPopup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => childPopup;

    try {
      await fireEvent.touchStart(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();

      expect(parentViewport).not.toHaveAttribute('data-nested-dialog-open');
      expect(childViewport).not.toHaveAttribute('data-nested-dialog-open');
      expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');

      await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 5 })],
      });
      await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 20 })],
      });
      await tick();
      await flushMicrotasks();

      expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('clears nested swiping when a nested drawer swipe is reversed before release', async () => {
    render(DrawerViewportHost, { mode: 'nested-child-button' });
    await tick();

    const parentPopup = screen.getByTestId('parent-popup');
    const childPopup = screen.getByTestId('child-popup');
    const button = screen.getByTestId('child-button');
    Object.defineProperty(childPopup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => childPopup;

    try {
      await fireEvent.touchStart(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();

      await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 5 })],
      });
      await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 20 })],
      });
      await tick();
      await flushMicrotasks();

      expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');

      await fireEvent.touchMove(button, {
        touches: [createTouch(button, { clientX: 0, clientY: 0 })],
      });
      await tick();
      await flushMicrotasks();

      expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
      expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('prevents touchmove at scroll top when swiping down on scrollable content', async () => {
    const handleTouchMove = vi.fn();
    render(DrawerViewportHost, {
      mode: 'scroll-y',
      swipeDirection: 'down',
      onTouchMove: handleTouchMove,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;

    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
    });
    const prevented = await fireEvent.touchMove(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 10 })],
    });

    expect(prevented).toBe(false);
    expect(handleTouchMove).not.toHaveBeenCalled();
  });

  it('prevents touchmove at scroll bottom when swiping up on scrollable content', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'up' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 80;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 20 })],
      });
      const touchMove = createNativeTouchMove(scroll, { clientX: 0, clientY: 10 });
      scroll.dispatchEvent(touchMove);
      await flushMicrotasks();

      expect(touchMove.defaultPrevented).toBe(true);
      expect(backdrop).toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('prevents touchmove when a scrollable ancestor wraps the popup at the top', async () => {
    render(DrawerViewportHost, { mode: 'scroll-ancestor' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;

    const item = screen.getByTestId('item');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => item;

    try {
      await fireEvent.touchStart(item, {
        touches: [createTouch(item, { clientX: 0, clientY: 0 })],
      });
      const touchMove = createNativeTouchMove(item, { clientX: 0, clientY: 10 });
      item.dispatchEvent(touchMove);
      await flushMicrotasks();

      expect(touchMove.defaultPrevented).toBe(true);
      expect(backdrop).toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('prevents touchmove when there is no scroll container', async () => {
    render(DrawerViewportHost, { mode: 'drawer-content-target' });
    await tick();

    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
      });
      const touchMove = createNativeTouchMove(popup, { clientX: 0, clientY: 10 });
      popup.dispatchEvent(touchMove);
      await flushMicrotasks();

      expect(touchMove.defaultPrevented).toBe(true);
      expect(backdrop).toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not block touchmove on native range inputs', async () => {
    render(DrawerViewportHost, { mode: 'range-input' });
    await tick();

    const range = screen.getByTestId('range');
    const backdrop = screen.getByTestId('backdrop');

    await fireEvent.touchStart(range, {
      touches: [createTouch(range, { clientX: 0, clientY: 0 })],
    });
    const dispatched = await fireEvent.touchMove(range, {
      touches: [createTouch(range, { clientX: 20, clientY: 0 })],
    });
    await flushMicrotasks();

    expect(dispatched).toBe(true);
    expect(backdrop).not.toHaveAttribute('data-swiping');
  });

  it('does not block touchmove on slider thumb range inputs', async () => {
    render(DrawerViewportHost, { mode: 'slider-range' });
    await tick();

    const sliderInput = screen.getByRole('slider');
    const backdrop = screen.getByTestId('backdrop');

    await fireEvent.touchStart(sliderInput, {
      touches: [createTouch(sliderInput, { clientX: 0, clientY: 0 })],
    });
    const dispatched = await fireEvent.touchMove(sliderInput, {
      touches: [createTouch(sliderInput, { clientX: 20, clientY: 0 })],
    });
    await flushMicrotasks();

    expect(dispatched).toBe(true);
    expect(backdrop).not.toHaveAttribute('data-swiping');
  });

  it('does not start swiping when adjusting input selection handles', async () => {
    render(DrawerViewportHost, { mode: 'input-selection' });
    await tick();

    const input = screen.getByTestId('input') as HTMLInputElement;
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');

    input.focus();
    input.setSelectionRange(0, 5);

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
      });
      expect(backdrop).not.toHaveAttribute('data-swiping');

      const dispatched = await fireEvent.touchMove(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 10 })],
      });
      await flushMicrotasks();

      expect(dispatched).toBe(true);
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not start swiping when adjusting textarea selection handles', async () => {
    render(DrawerViewportHost, { mode: 'textarea-selection' });
    await tick();

    const textarea = screen.getByTestId('textarea') as HTMLTextAreaElement;
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');

    textarea.focus();
    textarea.setSelectionRange(0, 5);

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
      });
      expect(backdrop).not.toHaveAttribute('data-swiping');

      const dispatched = await fireEvent.touchMove(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 10 })],
      });
      await flushMicrotasks();

      expect(dispatched).toBe(true);
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not start swiping when adjusting contenteditable selection handles', async () => {
    render(DrawerViewportHost, { mode: 'contenteditable-selection' });
    await tick();

    const editable = screen.getByTestId('editable');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    const selection = window.getSelection();
    expect(selection).not.toBeNull();
    expect(editable.firstChild).toBeTruthy();
    if (!selection || !editable.firstChild) {
      return;
    }

    editable.focus();
    const range = document.createRange();
    range.setStart(editable.firstChild, 0);
    range.setEnd(editable.firstChild, 5);
    selection.removeAllRanges();
    selection.addRange(range);

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
      });
      expect(backdrop).not.toHaveAttribute('data-swiping');

      const dispatched = await fireEvent.touchMove(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 10 })],
      });
      await flushMicrotasks();

      expect(dispatched).toBe(true);
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      selection.removeAllRanges();
    }
  });

  it('does not start swiping when adjusting regular text selection handles', async () => {
    render(DrawerViewportHost, { mode: 'text-selection' });
    await tick();

    const text = screen.getByTestId('text');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    const selection = window.getSelection();
    expect(selection).not.toBeNull();
    expect(text.firstChild).toBeTruthy();
    if (!selection || !text.firstChild) {
      return;
    }

    const range = document.createRange();
    range.setStart(text.firstChild, 0);
    range.setEnd(text.firstChild, 5);
    selection.removeAllRanges();
    selection.addRange(range);

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      await fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
      });
      expect(backdrop).not.toHaveAttribute('data-swiping');

      const dispatched = await fireEvent.touchMove(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 10 })],
      });
      await flushMicrotasks();

      expect(dispatched).toBe(true);
      expect(backdrop).not.toHaveAttribute('data-swiping');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      selection.removeAllRanges();
    }
  });

  it('allows touchmove when scrolling down from scroll top', async () => {
    const handleTouchMove = vi.fn();
    render(DrawerViewportHost, {
      mode: 'scroll-y',
      swipeDirection: 'down',
      onTouchMove: handleTouchMove,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;

    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
    });
    const prevented = await fireEvent.touchMove(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: -10 })],
    });

    expect(prevented).toBe(true);
    expect(handleTouchMove).toHaveBeenCalled();
  });

  it('does not start an opposite-direction swipe from scroll bottom for down drawers with snap points', async () => {
    render(DrawerViewportHost, {
      mode: 'scroll-y',
      swipeDirection: 'down',
      snapPoints: ['100px', 1],
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 80;

    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 40 })],
    });
    const moveAllowed = await fireEvent.touchMove(scroll, {
      touches: [createTouch(scroll, { clientX: 0, clientY: 20 })],
    });
    await flushMicrotasks();

    expect(moveAllowed).toBe(true);
    expect(backdrop).not.toHaveAttribute('data-swiping');
  });

  it('keeps damped snap-point styles when a duplicate-coordinate pointermove arrives', async () => {
    render(DrawerViewportHost, { mode: 'basic', snapPoints: ['100px', 1] });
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
        clientY: 100,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 100,
        pointerType: 'mouse',
      });
      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      expect(popup.style.transform).toBe('');
      const dampedMovementY = popup.style.getPropertyValue('--drawer-swipe-movement-y');
      expect(dampedMovementY).toBe('-10px');

      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        buttons: 1,
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      expect(popup.style.transform).toBe('');
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe(dampedMovementY);

      await fireEvent.pointerMove(viewport, {
        pointerId: 1,
        buttons: 1,
        clientX: 5,
        clientY: 0,
        pointerType: 'mouse',
      });
      await flushMicrotasks();

      expect(popup.style.transform).toBe('');
      expect(popup.style.getPropertyValue('--drawer-swipe-movement-y')).toBe(dampedMovementY);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('does not start an opposite-direction swipe from scroll right edge for right drawers', async () => {
    render(DrawerViewportHost, { mode: 'scroll-x', swipeDirection: 'right' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
    scroll.scrollLeft = 80;

    await fireEvent.touchStart(scroll, {
      touches: [createTouch(scroll, { clientX: 40, clientY: 0 })],
    });
    const moveAllowed = await fireEvent.touchMove(scroll, {
      touches: [createTouch(scroll, { clientX: 20, clientY: 0 })],
    });
    await flushMicrotasks();

    expect(moveAllowed).toBe(true);
    expect(backdrop).not.toHaveAttribute('data-swiping');
  });

  it('starts swipe-to-dismiss after a scrollable container reaches the dismiss edge', async () => {
    render(DrawerViewportHost, { mode: 'scroll-y', swipeDirection: 'down' });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 30;

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 30 })],
      });
      const firstMovePrevented = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 40 })],
      });
      expect(firstMovePrevented).toBe(true);
      expect(backdrop).not.toHaveAttribute('data-swiping');

      scroll.scrollTop = 0;

      const secondMovePrevented = await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 50 })],
      });
      expect(secondMovePrevented).toBe(false);
      await flushMicrotasks();

      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });

  it('dismisses from a top-edge scroll container with a touch swipe down', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'scroll-y',
      swipeDirection: 'down',
      onOpenChange: handleOpenChange,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;
    Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 140 })],
      });
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 0, clientY: 140 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it('dismisses from a bottom-edge scroll container with a touch swipe up', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'scroll-y',
      swipeDirection: 'up',
      onOpenChange: handleOpenChange,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 80;
    Object.defineProperty(popup, 'offsetHeight', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 140 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it('dismisses from a left-edge horizontal scroll container with a touch swipe right', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'scroll-x',
      swipeDirection: 'right',
      onOpenChange: handleOpenChange,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
    scroll.scrollLeft = 0;
    Object.defineProperty(popup, 'offsetWidth', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 140, clientY: 0 })],
      });
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 140, clientY: 0 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it('dismisses from a right-edge horizontal scroll container with a touch swipe left', async () => {
    const handleOpenChange = vi.fn();
    render(DrawerViewportHost, {
      mode: 'scroll-x',
      swipeDirection: 'left',
      onOpenChange: handleOpenChange,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
    scroll.scrollLeft = 80;
    Object.defineProperty(popup, 'offsetWidth', { value: 200, configurable: true });

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      await fireEvent.touchStart(scroll, {
        touches: [createTouch(scroll, { clientX: 140, clientY: 0 })],
      });
      await fireEvent.touchMove(scroll, {
        touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      expect(backdrop).toHaveAttribute('data-swiping', '');

      await fireEvent.touchEnd(scroll, {
        changedTouches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
      });
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it.each(['HTML scroller', 'SVG scroller', 'axis ignore marker'] as const)(
    'expands a collapsed sheet when the first move from a %s leaves the popup',
    async (kind) => {
      const handleSnapPointChange = vi.fn();
      render(DrawerViewportHost, {
        mode: 'expand-collapsed-cross',
        crossAxisKind: kind,
        viewportHeight: 400,
        popupHeight: 200,
        onSnapPointChange: handleSnapPointChange,
      });
      await tick();

      const popup = screen.getByTestId('popup');
      const backdrop = screen.getByTestId('backdrop');
      const viewport = screen.getByTestId('viewport');
      const scroll = screen.getByTestId('scroll');
      const target = screen.getByTestId('target');
      if (kind !== 'axis ignore marker') {
        Object.defineProperty(scroll, 'scrollWidth', { value: 120, configurable: true });
        Object.defineProperty(scroll, 'clientWidth', { value: 40, configurable: true });
      }

      await waitFor(() =>
        expect(popup.style.getPropertyValue('--drawer-snap-point-offset')).toBe('100px'),
      );

      const originalElementFromPoint = document.elementFromPoint;
      document.elementFromPoint = (_x, y) => (y >= 300 ? target : viewport);

      try {
        await fireEvent.touchStart(target, {
          touches: [createTouch(target, { clientX: 100, clientY: 305 })],
        });
        expect(backdrop).not.toHaveAttribute('data-swiping');

        await fireEvent.touchMove(target, {
          touches: [createTouch(target, { clientX: 100, clientY: 275 })],
        });
        expect(backdrop).toHaveAttribute('data-swiping');

        await fireEvent.touchMove(target, {
          touches: [createTouch(target, { clientX: 100, clientY: 125 })],
        });
        expect(parseFloat(popup.style.getPropertyValue('--drawer-swipe-movement-y'))).toBeLessThan(
          0,
        );

        await fireEvent.touchEnd(target, {
          changedTouches: [createTouch(target, { clientX: 100, clientY: 125 })],
        });
        await flushMicrotasks();

        expect(handleSnapPointChange).toHaveBeenCalledWith(
          '200px',
          expect.objectContaining({ reason: 'swipe' }),
        );

        handleSnapPointChange.mockClear();
        await fireEvent.touchStart(viewport, {
          touches: [createTouch(viewport, { clientX: 100, clientY: 275 })],
        });
        await fireEvent.touchMove(viewport, {
          touches: [createTouch(viewport, { clientX: 100, clientY: 125 })],
        });
        expect(backdrop).not.toHaveAttribute('data-swiping');
        await fireEvent.touchEnd(viewport, {
          changedTouches: [createTouch(viewport, { clientX: 100, clientY: 125 })],
        });
        await flushMicrotasks();
        expect(handleSnapPointChange).not.toHaveBeenCalled();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
      }
    },
  );

  it.each([{ pointerType: 'mouse' as const }, { pointerType: 'pen' as const }])(
    'does not start a $pointerType swipe when dragging from a portaled descendant onto the drawer',
    async ({ pointerType }) => {
      const portalContainer = document.createElement('div');
      document.body.append(portalContainer);
      const handleOpenChange = vi.fn();

      render(DrawerViewportV110Host, {
        scenario: 'portaled-descendant',
        portalContainer,
        onOpenChange: handleOpenChange,
      });
      await tick();

      const portaledPopup = screen.getByTestId('portaled-popup');
      const popup = screen.getByTestId('popup');
      const backdrop = screen.getByTestId('backdrop');
      setHeight(popup, 200);

      const originalElementFromPoint = document.elementFromPoint;
      let currentElementAtPoint: Element = portaledPopup;
      document.elementFromPoint = () => currentElementAtPoint;

      try {
        firePointer.down(portaledPopup, {
          button: 0,
          buttons: 1,
          pointerId: 1,
          pointerType,
          clientX: 0,
          clientY: 0,
          timeStamp: 1000,
        });

        currentElementAtPoint = popup;

        firePointer.move(popup, {
          buttons: 1,
          pointerId: 1,
          pointerType,
          clientX: 0,
          clientY: 20,
          timeStamp: 1020,
        });
        firePointer.move(popup, {
          buttons: 1,
          pointerId: 1,
          pointerType,
          clientX: 0,
          clientY: 140,
          timeStamp: 1040,
        });

        expect(backdrop).not.toHaveAttribute('data-swiping');

        firePointer.up(popup, {
          button: 0,
          buttons: 0,
          pointerId: 1,
          pointerType,
          clientX: 0,
          clientY: 140,
          timeStamp: 1060,
        });

        expect(handleOpenChange).not.toHaveBeenCalled();
      } finally {
        document.elementFromPoint = originalElementFromPoint;
        portalContainer.remove();
      }
    },
  );

  it('does not ignore a touch swipe on the drawer after a pen pointerdown in a portaled descendant', async () => {
    const portalContainer = document.createElement('div');
    document.body.append(portalContainer);

    render(DrawerViewportV110Host, {
      scenario: 'portaled-descendant',
      portalContainer,
    });
    await tick();

    const portaledPopup = screen.getByTestId('portaled-popup');
    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');

    const originalElementFromPoint = document.elementFromPoint;
    let currentElementAtPoint: Element = portaledPopup;
    document.elementFromPoint = () => currentElementAtPoint;

    try {
      expect(backdrop).not.toHaveAttribute('data-swiping');

      firePointer.down(portaledPopup, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        pointerType: 'pen',
        clientX: 0,
        clientY: 0,
        timeStamp: 1000,
      });

      currentElementAtPoint = popup;

      fireEvent.touchStart(popup, {
        touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
      });

      expect(backdrop).toHaveAttribute('data-swiping', '');
    } finally {
      document.elementFromPoint = originalElementFromPoint;
      portalContainer.remove();
    }
  });

  it('dismisses from a top-edge scroll container on a fast flick after a held press', async () => {
    const handleOpenChange = vi.fn();

    render(DrawerViewportV110Host, {
      scenario: 'held-flick-scroll',
      onOpenChange: handleOpenChange,
    });
    await tick();

    const scroll = screen.getByTestId('scroll');
    const backdrop = screen.getByTestId('backdrop');
    const popup = screen.getByTestId('popup');
    Object.defineProperty(scroll, 'scrollHeight', { value: 120, configurable: true });
    Object.defineProperty(scroll, 'clientHeight', { value: 40, configurable: true });
    scroll.scrollTop = 0;

    setHeight(popup, 300);

    function dispatchTouch(type: string, clientY: number, timeStamp: number) {
      const touch = { identifier: 1, target: scroll, clientX: 0, clientY };
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        touches: { value: type === 'touchend' ? [] : [touch] },
        changedTouches: { value: [touch] },
        timeStamp: { value: timeStamp },
      });
      fireEvent(scroll, event);
    }

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => scroll;

    try {
      // The finger rests for 200ms before a 50px flick, below half the 300px popup.
      dispatchTouch('touchstart', 0, 1000);
      dispatchTouch('touchmove', 25, 1200);
      expect(backdrop).toHaveAttribute('data-swiping', '');

      dispatchTouch('touchmove', 50, 1232);
      dispatchTouch('touchend', 50, 1248);
      await flushMicrotasks();
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }

    expect(handleOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'swipe' }),
    );
  });

  it('applies --drawer-swipe-strength to Drawer.Backdrop on fast swipe release', async () => {
    render(DrawerViewportV110Host, { scenario: 'backdrop-swipe-strength' });
    await tick();

    const popup = screen.getByTestId('popup');
    const backdrop = screen.getByTestId('backdrop');
    setHeight(popup, 300);

    expect(backdrop.style.getPropertyValue('--drawer-swipe-strength')).toBe('1');

    const originalElementFromPoint = document.elementFromPoint;
    document.elementFromPoint = () => popup;

    try {
      firePointer.down(popup, {
        button: 0,
        buttons: 1,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 0,
        clientY: 0,
        timeStamp: 1000,
      });
      firePointer.move(popup, {
        buttons: 1,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 0,
        clientY: 0,
        timeStamp: 1005,
      });
      firePointer.move(popup, {
        buttons: 1,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 0,
        clientY: 160,
        timeStamp: 1045,
      });
      firePointer.up(popup, {
        button: 0,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: 0,
        clientY: 160,
        timeStamp: 1055,
      });
      await tick();

      const backdropStrength = parseFloat(
        backdrop.style.getPropertyValue('--drawer-swipe-strength'),
      );
      const popupStrength = parseFloat(popup.style.getPropertyValue('--drawer-swipe-strength'));
      expect(backdropStrength).toBeGreaterThan(0);
      expect(backdropStrength).toBeLessThan(1);
      expect(backdropStrength).toBeCloseTo(popupStrength, 5);
    } finally {
      document.elementFromPoint = originalElementFromPoint;
    }
  });
});
