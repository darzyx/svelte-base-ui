import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ScrollAreaScrollbarHost from './__fixtures__/ScrollAreaScrollbarHost.svelte';

function dispatchPointer(target: Element, type: string, init: PointerEventInit = {}): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

describe('<ScrollArea.Scrollbar /> (browser)', () => {
  describe('track click by axis', () => {
    async function renderAxisTrack(
      orientation: 'horizontal' | 'vertical',
      direction: 'ltr' | 'rtl',
    ) {
      const { getByTestId } = await render(ScrollAreaScrollbarHost, {
        mode: 'track-axis',
        orientation,
        direction,
      });

      const viewport = getByTestId('viewport').element() as HTMLDivElement;
      const scrollbar = getByTestId('scrollbar').element() as HTMLElement;
      const thumb = getByTestId('thumb').element() as HTMLElement;
      await expect.poll(() => thumb.offsetWidth + thumb.offsetHeight).toBeGreaterThan(0);

      return { viewport, scrollbar };
    }

    it('scrolls down when clicking below the thumb on a vertical track', async () => {
      const { viewport, scrollbar } = await renderAxisTrack('vertical', 'ltr');
      const rect = scrollbar.getBoundingClientRect();

      dispatchPointer(scrollbar, 'pointerdown', {
        button: 0,
        clientX: rect.left + rect.width / 2,
        clientY: rect.bottom - 5,
        pointerId: 1,
      });

      expect(viewport.scrollTop).toBeGreaterThan(0);
    });

    it('scrolls right when clicking the end of a horizontal LTR track', async () => {
      const { viewport, scrollbar } = await renderAxisTrack('horizontal', 'ltr');
      const rect = scrollbar.getBoundingClientRect();

      dispatchPointer(scrollbar, 'pointerdown', {
        button: 0,
        clientX: rect.right - 5,
        clientY: rect.top + rect.height / 2,
        pointerId: 1,
      });

      expect(viewport.scrollLeft).toBeGreaterThan(0);
    });

    it('scrolls into the negative RTL range when clicking a horizontal RTL track', async () => {
      const { viewport, scrollbar } = await renderAxisTrack('horizontal', 'rtl');
      const rect = scrollbar.getBoundingClientRect();

      dispatchPointer(scrollbar, 'pointerdown', {
        button: 0,
        clientX: rect.left + 5,
        clientY: rect.top + rect.height / 2,
        pointerId: 1,
      });

      expect(viewport.scrollLeft).toBeLessThan(0);
    });
  });

  describe('scroll snap on track press', () => {
    it('does not snap the initial jump-to-click position', async () => {
      const { getByTestId } = await render(ScrollAreaScrollbarHost, {
        mode: 'track-snap-browser',
      });

      const viewport = getByTestId('viewport').element() as HTMLDivElement;
      const scrollbar = getByTestId('scrollbar').element() as HTMLElement;
      const thumb = getByTestId('thumb').element() as HTMLElement;
      await expect.poll(() => thumb.offsetWidth).toBeGreaterThan(0);

      const targetScroll = 900;
      const maxScroll = viewport.scrollWidth - viewport.clientWidth;
      const maxThumbOffset = scrollbar.offsetWidth - thumb.offsetWidth;
      const rect = scrollbar.getBoundingClientRect();
      const clickX =
        rect.left + (targetScroll / maxScroll) * maxThumbOffset + thumb.offsetWidth / 2;

      dispatchPointer(scrollbar, 'pointerdown', {
        button: 0,
        clientX: clickX,
        clientY: rect.top + rect.height / 2,
        pointerId: 1,
      });

      expect(Math.abs(viewport.scrollLeft - targetScroll)).toBeLessThanOrEqual(1);

      dispatchPointer(scrollbar, 'pointerup', { pointerId: 1 });
      await expect.poll(() => viewport.scrollLeft % 200).toBe(0);
    });
  });

  describe('non-positive thumb offset', () => {
    async function renderShortTrack(trackHeight: number) {
      const { getByTestId } = await render(ScrollAreaScrollbarHost, {
        mode: 'short-track',
        trackHeight,
      });

      const viewport = getByTestId('viewport').element() as HTMLDivElement;
      const verticalScrollbar = getByTestId('vertical').element() as HTMLElement;
      const thumb = getByTestId('thumb').element() as HTMLElement;
      await expect.poll(() => thumb.offsetHeight).toBeGreaterThan(0);

      return { viewport, verticalScrollbar, thumb };
    }

    it('does not jump the scroll when dragging a thumb that fills the track', async () => {
      const { viewport, thumb } = await renderShortTrack(16);

      viewport.scrollTop = 400;
      dispatchPointer(thumb, 'pointerdown', { button: 0, clientY: 0, pointerId: 1 });
      dispatchPointer(thumb, 'pointermove', { clientY: 5, pointerId: 1, buttons: 1 });

      expect(viewport.scrollTop).toBe(400);
    });

    it('does not jump the scroll when dragging a thumb taller than the track', async () => {
      const { viewport, thumb } = await renderShortTrack(10);

      viewport.scrollTop = 400;
      dispatchPointer(thumb, 'pointerdown', { button: 0, clientY: 0, pointerId: 1 });
      dispatchPointer(thumb, 'pointermove', { clientY: 5, pointerId: 1, buttons: 1 });

      expect(viewport.scrollTop).toBe(400);
    });

    it('does not jump the scroll when clicking a track whose thumb fills the track', async () => {
      const { viewport, verticalScrollbar } = await renderShortTrack(16);

      viewport.scrollTop = 400;
      dispatchPointer(verticalScrollbar, 'pointerdown', { button: 0, clientY: 5, pointerId: 1 });

      expect(viewport.scrollTop).toBe(400);
    });

    it('does not jump the scroll when clicking a track whose thumb is taller than the track', async () => {
      const { viewport, verticalScrollbar } = await renderShortTrack(10);

      viewport.scrollTop = 400;
      dispatchPointer(verticalScrollbar, 'pointerdown', { button: 0, clientY: 5, pointerId: 1 });

      expect(viewport.scrollTop).toBe(400);
    });
  });

  describe('wheel', () => {
    it('registers after the horizontal scrollbar becomes visible', async () => {
      const { getByTestId } = await render(ScrollAreaScrollbarHost, {
        mode: 'wheel-visible-rtl',
      });

      const viewport = getByTestId('viewport').element() as HTMLDivElement;
      await expect.poll(() => getByTestId('horizontal').query()).not.toBeNull();
      const horizontalScrollbar = getByTestId('horizontal').element() as HTMLElement;

      await expect.element(horizontalScrollbar).toHaveAttribute('data-has-overflow-x');

      horizontalScrollbar.dispatchEvent(
        new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: -50 }),
      );

      expect(viewport.scrollLeft).toBe(-50);
    });
  });

  describe('data overflow attributes (scrollbars)', () => {
    it('applies data attributes on vertical and horizontal scrollbars', async () => {
      const { getByTestId } = await render(ScrollAreaScrollbarHost, { mode: 'overflow-attrs' });

      const viewport = getByTestId('viewport').element() as HTMLElement;
      await expect.poll(() => getByTestId('scrollbar-vertical').query()).not.toBeNull();
      await expect.poll(() => getByTestId('scrollbar-horizontal').query()).not.toBeNull();

      const vScrollbar = getByTestId('scrollbar-vertical').element() as HTMLElement;
      const hScrollbar = getByTestId('scrollbar-horizontal').element() as HTMLElement;

      await expect
        .poll(() => ({
          vHasOverflowY: vScrollbar.hasAttribute('data-has-overflow-y'),
          vOverflowYStart: vScrollbar.hasAttribute('data-overflow-y-start'),
          vOverflowYEnd: vScrollbar.hasAttribute('data-overflow-y-end'),
          hHasOverflowX: hScrollbar.hasAttribute('data-has-overflow-x'),
          hOverflowXStart: hScrollbar.hasAttribute('data-overflow-x-start'),
          hOverflowXEnd: hScrollbar.hasAttribute('data-overflow-x-end'),
        }))
        .toEqual({
          vHasOverflowY: true,
          vOverflowYStart: false,
          vOverflowYEnd: true,
          hHasOverflowX: true,
          hOverflowXStart: false,
          hOverflowXEnd: true,
        });

      const halfY = (viewport.scrollHeight - viewport.clientHeight) / 2;
      const halfX = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = halfY;
      viewport.scrollLeft = halfX;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(vScrollbar).toHaveAttribute('data-overflow-y-start');
      await expect.element(vScrollbar).toHaveAttribute('data-overflow-y-end');
      await expect.element(hScrollbar).toHaveAttribute('data-overflow-x-start');
      await expect.element(hScrollbar).toHaveAttribute('data-overflow-x-end');
    });
  });
});
