import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { ScrollArea } from '../index.js';
import { SCROLL_TIMEOUT } from '../constants.js';
import { describeConformance } from '../../test/describeConformance.js';
import ScrollAreaScrollbarHost from './__fixtures__/ScrollAreaScrollbarHost.svelte';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('<ScrollArea.Scrollbar />', () => {
  describeConformance(ScrollArea.Scrollbar, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ScrollAreaScrollbarHost,
    wrapperProps: { mode: 'wrapper' },
    componentProps: { keepMounted: true },
  }));

  it('is hidden from the accessibility tree by default', () => {
    render(ScrollAreaScrollbarHost, { mode: 'aria-hidden', overrideAriaHidden: false });

    expect(screen.getByTestId('scrollbar')).toHaveAttribute('aria-hidden', 'true');
  });

  it('allows overriding aria-hidden', () => {
    render(ScrollAreaScrollbarHost, { mode: 'aria-hidden', overrideAriaHidden: true });

    expect(screen.getByTestId('scrollbar')).not.toHaveAttribute('aria-hidden');
  });

  it('sets the orientation data attribute', () => {
    render(ScrollAreaScrollbarHost, { mode: 'orientation', orientation: 'horizontal' });

    expect(screen.getByTestId('scrollbar')).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('supports a custom scrollbar renderer that does not forward its ref', () => {
    render(ScrollAreaScrollbarHost, { mode: 'no-ref-renderer' });

    expect(screen.getByTestId('scrollbar')).toBeInTheDocument();
  });

  describe('data-scrolling attribute', () => {
    it('adds [data-scrolling] attribute when viewport is scrolled in the correct direction', async () => {
      vi.useFakeTimers();

      render(ScrollAreaScrollbarHost, { mode: 'data-scrolling' });

      const verticalScrollbar = screen.getByTestId('vertical');
      const horizontalScrollbar = screen.getByTestId('horizontal');
      const viewport = screen.getByTestId('viewport');

      expect(verticalScrollbar).not.toHaveAttribute('data-scrolling');
      expect(horizontalScrollbar).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, {
        target: {
          scrollTop: 1,
        },
      });

      expect(verticalScrollbar).toHaveAttribute('data-scrolling', '');
      expect(horizontalScrollbar).not.toHaveAttribute('data-scrolling');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT - 1);

      expect(verticalScrollbar).toHaveAttribute('data-scrolling', '');
      expect(horizontalScrollbar).not.toHaveAttribute('data-scrolling');

      await fireEvent.pointerEnter(viewport);
      await fireEvent.scroll(viewport, {
        target: {
          scrollLeft: 1,
        },
      });

      await vi.advanceTimersByTimeAsync(1);

      expect(verticalScrollbar).not.toHaveAttribute('data-scrolling');
      expect(horizontalScrollbar).toHaveAttribute('data-scrolling');

      await vi.advanceTimersByTimeAsync(SCROLL_TIMEOUT - 2);

      expect(verticalScrollbar).not.toHaveAttribute('data-scrolling');
      expect(horizontalScrollbar).toHaveAttribute('data-scrolling');

      await vi.advanceTimersByTimeAsync(1);

      expect(verticalScrollbar).not.toHaveAttribute('data-scrolling');
      expect(horizontalScrollbar).not.toHaveAttribute('data-scrolling');
    });
  });

  describe('data-hovering attribute', () => {
    it('detects a viewport that is already hovered on mount', async () => {
      const originalMatches = Element.prototype.matches;
      const matchesSpy = vi.spyOn(Element.prototype, 'matches').mockImplementation(function matches(
        this: Element,
        selector: string,
      ) {
        if (selector === ':hover' && (this as HTMLElement).dataset.testid === 'viewport') {
          return true;
        }
        return originalMatches.call(this, selector);
      });

      try {
        render(ScrollAreaScrollbarHost, { mode: 'hover-simple' });

        await waitFor(() =>
          expect(screen.getByTestId('scrollbar')).toHaveAttribute('data-hovering'),
        );
      } finally {
        matchesSpy.mockRestore();
      }
    });

    it('does not enter hover state for touch pointers', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'hover-simple' });

      const root = screen.getByTestId('root');
      const scrollbar = screen.getByTestId('scrollbar');

      await fireEvent.pointerEnter(root, { pointerType: 'touch' });

      expect(scrollbar).not.toHaveAttribute('data-hovering');
    });

    it('adds [data-hovering] when the synthetic pointer target differs from the native path', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'hover-overflow' });

      const root = screen.getByTestId('root');
      const viewport = screen.getByTestId('viewport');
      const verticalScrollbar = screen.getByTestId('vertical');

      await fireEvent.pointerLeave(root, { pointerType: 'mouse' });
      expect(verticalScrollbar).not.toHaveAttribute('data-hovering');

      const PointerEventCtor = window.PointerEvent ?? window.Event;
      // Svelte 5 attaches `onpointermove` via document-level event delegation (which walks
      // `composedPath()`), whereas React synthesizes `onPointerEnter` from `pointerover`.
      // Putting `document.body` first while keeping `root` in the path exercises the same
      // `contains(rootEl, event.target)` vs `composedPath()[0]` divergence check.
      const event = new PointerEventCtor('pointermove', {
        bubbles: true,
      });

      Object.defineProperties(event, {
        composedPath: {
          configurable: true,
          value: () => [document.body, viewport, root],
        },
        pointerType: {
          configurable: true,
          value: 'mouse',
        },
      });

      await fireEvent(viewport, event);

      expect(verticalScrollbar).toHaveAttribute('data-hovering', '');

      await fireEvent.pointerLeave(root, { pointerType: 'mouse' });

      expect(verticalScrollbar).not.toHaveAttribute('data-hovering');
    });

    it('respects preventBaseUIHandler() on Root pointer handlers', async () => {
      render(ScrollAreaScrollbarHost, {
        mode: 'hover-overflow',
        rootProps: {
          onpointerenter(event: any) {
            event.preventBaseUIHandler();
          },
          onpointermove(event: any) {
            event.preventBaseUIHandler();
          },
        },
      });

      const root = screen.getByTestId('root');
      const verticalScrollbar = screen.getByTestId('vertical');

      await fireEvent.pointerEnter(root, { pointerType: 'mouse' });
      await fireEvent.pointerMove(root, { pointerType: 'mouse' });

      expect(verticalScrollbar).not.toHaveAttribute('data-hovering');
    });
  });

  describe('track pointer down', () => {
    it('ignores non-primary pointer presses', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-snap' });

      const viewport = screen.getByTestId('viewport');
      await fireEvent.pointerDown(screen.getByTestId('scrollbar'), {
        button: 2,
        clientY: 100,
        pointerId: 1,
      });

      expect(viewport.scrollTop).toBe(0);
      expect(viewport.style.scrollSnapType).toBe('y mandatory');
    });

    it('handles a track press when no viewport is mounted', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-no-viewport' });

      const scrollbar = screen.getByTestId('scrollbar');
      await fireEvent.pointerDown(scrollbar, { button: 0, clientY: 100, pointerId: 1 });

      expect(scrollbar).not.toHaveAttribute('data-scrolling');
    });

    it('does not start a track gesture without a thumb', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-no-thumb' });

      const viewport = screen.getByTestId('viewport');
      await fireEvent.pointerDown(screen.getByTestId('scrollbar'), {
        button: 0,
        clientY: 100,
        pointerId: 1,
      });

      expect(viewport.scrollTop).toBe(0);
      expect(viewport.style.scrollSnapType).toBe('y mandatory');
    });

    it('ignores thumb clicks when the native path differs from the synthetic target', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-vertical' });

      const viewport = screen.getByTestId('viewport') as HTMLDivElement;
      const verticalScrollbar = screen.getByTestId('vertical');
      const thumb = screen.getByTestId('thumb');

      Object.defineProperties(viewport, {
        clientHeight: { configurable: true, value: 200 },
        scrollHeight: { configurable: true, value: 1000 },
        scrollTop: { configurable: true, writable: true, value: 0 },
      });

      Object.defineProperties(verticalScrollbar, {
        offsetHeight: { configurable: true, value: 200 },
        getBoundingClientRect: {
          configurable: true,
          value: () => ({ top: 0 }),
        },
      });

      Object.defineProperty(thumb, 'offsetHeight', {
        configurable: true,
        value: 40,
      });

      const event = new MouseEvent('pointerdown', {
        bubbles: true,
        button: 0,
        clientY: 160,
      });

      Object.defineProperty(event, 'composedPath', {
        configurable: true,
        value: () => [thumb, verticalScrollbar],
      });

      await fireEvent(verticalScrollbar, event);

      expect(viewport.scrollTop).toBe(0);
    });

    it('marks the scroll area as scrolling when pressing the track', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-vertical' });

      const viewport = screen.getByTestId('viewport') as HTMLDivElement;
      const verticalScrollbar = screen.getByTestId('vertical');
      const thumb = screen.getByTestId('thumb');

      Object.defineProperties(viewport, {
        clientHeight: { configurable: true, value: 200 },
        scrollHeight: { configurable: true, value: 1000 },
        scrollTop: { configurable: true, writable: true, value: 0 },
      });

      Object.defineProperties(verticalScrollbar, {
        offsetHeight: { configurable: true, value: 200 },
        getBoundingClientRect: {
          configurable: true,
          value: () => ({ top: 0 }),
        },
      });

      Object.defineProperties(thumb, {
        offsetHeight: { configurable: true, value: 40 },
        setPointerCapture: { configurable: true, value: () => {} },
      });

      await fireEvent.pointerDown(verticalScrollbar, { button: 0, clientY: 160, pointerId: 1 });

      expect(viewport.scrollTop).not.toBe(0);
      await waitFor(() => expect(verticalScrollbar).toHaveAttribute('data-scrolling'));
    });

    it('clears track drag state on pointer cancel', async () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-vertical' });

      const viewport = screen.getByTestId('viewport') as HTMLDivElement;
      const verticalScrollbar = screen.getByTestId('vertical');
      const thumb = screen.getByTestId('thumb');

      Object.defineProperties(viewport, {
        clientHeight: { configurable: true, value: 200 },
        scrollHeight: { configurable: true, value: 1000 },
        scrollTop: { configurable: true, writable: true, value: 0 },
      });

      Object.defineProperties(verticalScrollbar, {
        offsetHeight: { configurable: true, value: 200 },
        getBoundingClientRect: {
          configurable: true,
          value: () => ({ top: 0 }),
        },
      });

      Object.defineProperties(thumb, {
        offsetHeight: { configurable: true, value: 40 },
        setPointerCapture: { configurable: true, value: () => {} },
        hasPointerCapture: { configurable: true, value: () => false },
      });

      await fireEvent.pointerDown(verticalScrollbar, { button: 0, clientY: 160, pointerId: 1 });

      const scrollTopAfterTrackPress = viewport.scrollTop;

      await fireEvent.pointerCancel(verticalScrollbar, { pointerId: 1 });
      await fireEvent.pointerMove(thumb, { clientY: 180, pointerId: 1, buttons: 1 });

      expect(viewport.scrollTop).toBe(scrollTopAfterTrackPress);
    });
  });

  describe('track mouse down', () => {
    it.each([
      { name: 'primary', button: 0 },
      { name: 'middle', button: 1 },
      { name: 'secondary', button: 2 },
    ])(
      'cancels a $name press on the track so focus stays on the active element',
      ({ button }) => {
        render(ScrollAreaScrollbarHost, { mode: 'track-mousedown' });

        const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button });
        screen.getByTestId('scrollbar').dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
      },
    );

    it('cancels the press on the thumb so focus stays on the active element', () => {
      render(ScrollAreaScrollbarHost, { mode: 'track-mousedown' });

      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
      screen.getByTestId('thumb').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('wheel', () => {
    function renderWheelTest(props: {
      direction?: 'ltr' | 'rtl';
      orientation?: 'horizontal' | 'vertical';
      scrollLeft?: number;
      scrollTop?: number;
    }) {
      const {
        direction = 'ltr',
        orientation = 'horizontal',
        scrollLeft = 0,
        scrollTop = 0,
      } = props;

      render(ScrollAreaScrollbarHost, { mode: 'wheel', direction, orientation });

      const viewport = screen.getByTestId('viewport') as HTMLDivElement;
      const scrollbar = screen.getByTestId('scrollbar');

      Object.defineProperties(viewport, {
        clientHeight: { configurable: true, value: 200 },
        clientWidth: { configurable: true, value: 200 },
        scrollHeight: { configurable: true, value: 1000 },
        scrollWidth: { configurable: true, value: 1000 },
        scrollLeft: { configurable: true, writable: true, value: scrollLeft },
        scrollTop: { configurable: true, writable: true, value: scrollTop },
      });

      return { viewport, scrollbar };
    }

    it('allows horizontal scrolling away from the RTL start edge', async () => {
      const { viewport, scrollbar } = renderWheelTest({ direction: 'rtl' });

      await fireEvent.wheel(scrollbar, { deltaX: -50 });

      expect(viewport.scrollLeft).toBe(-50);
    });

    it('clamps horizontal LTR wheel scrolling at both edges', async () => {
      const { viewport, scrollbar } = renderWheelTest({ direction: 'ltr' });

      await fireEvent.wheel(scrollbar, { deltaX: -50 });
      expect(viewport.scrollLeft).toBe(0);

      viewport.scrollLeft = 790;
      await fireEvent.wheel(scrollbar, { deltaX: 50 });
      expect(viewport.scrollLeft).toBe(800);

      await fireEvent.wheel(scrollbar, { deltaX: 50 });
      expect(viewport.scrollLeft).toBe(800);
    });

    it('clamps horizontal RTL wheel scrolling at both edges', async () => {
      const { viewport, scrollbar } = renderWheelTest({ direction: 'rtl' });

      await fireEvent.wheel(scrollbar, { deltaX: 50 });
      expect(viewport.scrollLeft).toBe(0);

      viewport.scrollLeft = -100;
      await fireEvent.wheel(scrollbar, { deltaX: 50 });
      expect(viewport.scrollLeft).toBe(-50);

      viewport.scrollLeft = -790;
      await fireEvent.wheel(scrollbar, { deltaX: -50 });
      expect(viewport.scrollLeft).toBe(-800);

      await fireEvent.wheel(scrollbar, { deltaX: -50 });
      expect(viewport.scrollLeft).toBe(-800);

      viewport.scrollLeft = -10;
      await fireEvent.wheel(scrollbar, { deltaX: 50 });
      expect(viewport.scrollLeft).toBe(0);
    });

    it('clamps vertical wheel scrolling at both edges', async () => {
      const { viewport, scrollbar } = renderWheelTest({ orientation: 'vertical' });

      await fireEvent.wheel(scrollbar, { deltaY: -50 });
      expect(viewport.scrollTop).toBe(0);

      viewport.scrollTop = 790;
      await fireEvent.wheel(scrollbar, { deltaY: 50 });
      expect(viewport.scrollTop).toBe(800);

      await fireEvent.wheel(scrollbar, { deltaY: 50 });
      expect(viewport.scrollTop).toBe(800);
    });

    it('preventDefaults only when it consumes the scroll, allowing chaining at edges', () => {
      const { viewport, scrollbar } = renderWheelTest({ orientation: 'vertical' });

      viewport.scrollTop = 400;
      const consumed = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 50 });
      expect(scrollbar.dispatchEvent(consumed)).toBe(false);

      viewport.scrollTop = 800;
      const atEnd = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 50 });
      expect(scrollbar.dispatchEvent(atEnd)).toBe(true);

      viewport.scrollTop = 0;
      const atStart = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -50 });
      expect(scrollbar.dispatchEvent(atStart)).toBe(true);
    });

    it('ignores zero-delta wheel events', () => {
      const { viewport, scrollbar } = renderWheelTest({
        orientation: 'vertical',
        scrollTop: 400,
      });

      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 0 });
      expect(scrollbar.dispatchEvent(event)).toBe(true);
      expect(viewport.scrollTop).toBe(400);
      expect(scrollbar).not.toHaveAttribute('data-scrolling');
    });

    it('does not intercept browser zoom gestures', () => {
      const { viewport, scrollbar } = renderWheelTest({
        orientation: 'vertical',
        scrollTop: 400,
      });

      const event = new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: 50,
      });
      expect(scrollbar.dispatchEvent(event)).toBe(true);
      expect(viewport.scrollTop).toBe(400);
      expect(scrollbar).not.toHaveAttribute('data-scrolling');
    });

    it('marks the scroll area as scrolling when wheeling over the scrollbar', async () => {
      const { scrollbar } = renderWheelTest({ orientation: 'vertical' });

      await fireEvent.wheel(scrollbar, { deltaY: 50 });

      await waitFor(() => expect(scrollbar).toHaveAttribute('data-scrolling'));
    });

    it('marks the scroll area as scrolling when wheeling over the horizontal scrollbar', async () => {
      const { scrollbar } = renderWheelTest({ orientation: 'horizontal' });

      await fireEvent.wheel(scrollbar, { deltaX: 50 });

      await waitFor(() => expect(scrollbar).toHaveAttribute('data-scrolling'));
    });

    it('does not mark the scroll area as scrolling when chaining at an edge', async () => {
      const { viewport, scrollbar } = renderWheelTest({ orientation: 'vertical' });

      viewport.scrollTop = 800;
      await fireEvent.wheel(scrollbar, { deltaY: 50 });

      expect(scrollbar).not.toHaveAttribute('data-scrolling');
    });
  });
});
