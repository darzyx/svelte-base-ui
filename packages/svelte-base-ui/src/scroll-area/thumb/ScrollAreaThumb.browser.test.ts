import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ScrollAreaThumbHost from './__fixtures__/ScrollAreaThumbHost.svelte';

function dispatchPointer(
  target: Element,
  type: string,
  init: PointerEventInit = {},
): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

describe('<ScrollArea.Thumb /> (browser)', () => {
  describe('horizontal dragging', () => {
    async function renderHorizontal(direction: 'ltr' | 'rtl') {
      const { getByTestId } = await render(ScrollAreaThumbHost, {
        mode: 'horizontal-drag',
        direction,
      });

      const viewport = getByTestId('viewport').element() as HTMLElement;
      const scrollbar = getByTestId('scrollbar').element() as HTMLElement;
      const thumb = getByTestId('thumb').element() as HTMLElement;
      await expect.poll(() => thumb.offsetWidth).toBeGreaterThan(0);

      return { scrollbar, thumb, viewport };
    }

    it('updates LTR scroll position and pointer capture state', async () => {
      const { scrollbar, thumb, viewport } = await renderHorizontal('ltr');
      const setPointerCapture = vi.spyOn(thumb, 'setPointerCapture').mockImplementation(() => {});
      vi.spyOn(thumb, 'hasPointerCapture').mockReturnValue(true);
      const releasePointerCapture = vi
        .spyOn(thumb, 'releasePointerCapture')
        .mockImplementation(() => {});
      const rect = thumb.getBoundingClientRect();

      dispatchPointer(thumb, 'pointerdown', {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      });
      dispatchPointer(thumb, 'pointermove', {
        buttons: 1,
        pointerId: 1,
        clientX: rect.left + rect.width / 2 + 20,
        clientY: rect.top + rect.height / 2,
      });

      expect(setPointerCapture).toHaveBeenCalledTimes(1);
      expect(viewport.scrollLeft).toBeGreaterThan(0);
      await expect.element(scrollbar).toHaveAttribute('data-scrolling');

      dispatchPointer(thumb, 'pointerup', {
        button: 0,
        buttons: 0,
        pointerId: 1,
        clientX: rect.left + rect.width / 2 + 20,
        clientY: rect.top + rect.height / 2,
      });

      expect(releasePointerCapture).toHaveBeenCalled();
    });

    it('uses the negative RTL range and clears scrolling on pointer cancel', async () => {
      const { scrollbar, thumb, viewport } = await renderHorizontal('rtl');
      vi.spyOn(thumb, 'setPointerCapture').mockImplementation(() => {});
      vi.spyOn(thumb, 'hasPointerCapture').mockReturnValue(false);
      const rect = thumb.getBoundingClientRect();

      dispatchPointer(thumb, 'pointerdown', {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      });
      dispatchPointer(thumb, 'pointermove', {
        buttons: 1,
        pointerId: 1,
        clientX: rect.left + rect.width / 2 - 20,
        clientY: rect.top + rect.height / 2,
      });

      expect(viewport.scrollLeft).toBeLessThan(0);
      await expect.element(scrollbar).toHaveAttribute('data-scrolling');
      expect(() => dispatchPointer(thumb, 'pointercancel', { pointerId: 1 })).not.toThrow();
      await expect.element(scrollbar).not.toHaveAttribute('data-scrolling');
    });
  });

  it('ends a drag whose release was missed instead of scrolling on hover', async () => {
    const { getByTestId } = await render(ScrollAreaThumbHost, { mode: 'missed-release' });

    const viewport = getByTestId('viewport').element() as HTMLElement;
    const thumb = getByTestId('thumb').element() as HTMLElement;
    await expect.poll(() => thumb.offsetHeight).toBeGreaterThan(0);

    Object.defineProperties(thumb, {
      setPointerCapture: { configurable: true, value: () => {} },
      hasPointerCapture: { configurable: true, value: () => false },
    });

    dispatchPointer(thumb, 'pointerdown', { button: 0, clientY: 0, pointerId: 1 });
    expect(viewport.style.scrollSnapType).toBe('none');

    dispatchPointer(thumb, 'pointermove', { clientY: 20, pointerId: 1, buttons: 1 });
    expect(viewport.scrollTop).toBeGreaterThan(0);
    const scrolled = viewport.scrollTop;

    // A different pointer hovering over the thumb must not end the active drag.
    dispatchPointer(thumb, 'pointermove', { clientY: 60, pointerId: 2, buttons: 0 });
    expect(viewport.scrollTop).toBe(scrolled);
    expect(viewport.style.scrollSnapType).toBe('none');

    dispatchPointer(thumb, 'pointermove', { clientY: 60, pointerId: 1, buttons: 1 });
    expect(viewport.scrollTop).toBeGreaterThan(scrolled);
    const continuedScroll = viewport.scrollTop;
    await expect.element(thumb).toHaveAttribute('data-scrolling');

    // First buttonless move must end the drag rather than scroll and clear scrolling immediately.
    dispatchPointer(thumb, 'pointermove', { clientY: 100, pointerId: 1, buttons: 0 });
    expect(viewport.scrollTop).toBe(continuedScroll);
    expect(viewport.style.scrollSnapType).toBe('y mandatory');
    await expect.element(thumb).not.toHaveAttribute('data-scrolling');

    dispatchPointer(thumb, 'pointermove', { clientY: 140, pointerId: 1, buttons: 0 });
    expect(viewport.scrollTop).toBe(continuedScroll);
  });
});
