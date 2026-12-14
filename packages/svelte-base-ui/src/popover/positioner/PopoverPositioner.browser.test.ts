import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PopoverPositionerHost from './__fixtures__/PopoverPositionerHost.svelte';

const popupWidth = 52;
const popupHeight = 24;
const anchorWidth = 72;
const anchorHeight = 36;
const triggerStyle = { width: anchorWidth, height: anchorHeight };
const popupStyle = { width: popupWidth, height: popupHeight };

function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('<Popover.Positioner /> (browser)', () => {
  let prevMargin = '';

  beforeEach(() => {
    prevMargin = document.body.style.margin;
    document.body.style.margin = '0';
  });

  afterEach(() => {
    document.body.style.margin = prevMargin;
  });

  it('remains anchored if keepMounted=false', async () => {
    const screen = await render(PopoverPositionerHost, {
      scenario: 'anchored',
      top: 0,
      keepMounted: false,
    });
    const positioner = screen.getByTestId('positioner').element() as HTMLElement;

    const initial = { x: 5, y: 100 };
    const final = { x: 5, y: 200 };

    await vi.waitFor(() => {
      expect(positioner.getBoundingClientRect()).toMatchObject(initial);
    });

    await screen.rerender({ scenario: 'anchored', top: 100, keepMounted: false });

    await vi.waitFor(() => {
      expect(positioner.getBoundingClientRect()).toMatchObject(final);
    });
  });

  it('remains anchored if keepMounted=true', async () => {
    const screen = await render(PopoverPositionerHost, {
      scenario: 'anchored',
      top: 0,
      keepMounted: true,
    });
    const positioner = screen.getByTestId('positioner').element() as HTMLElement;

    const initial = { x: 5, y: 100 };
    const final = { x: 5, y: 200 };

    await vi.waitFor(() => {
      expect(positioner.getBoundingClientRect()).toMatchObject(initial);
    });

    await screen.rerender({ scenario: 'anchored', top: 100, keepMounted: true });

    await vi.waitFor(() => {
      expect(positioner.getBoundingClientRect()).toMatchObject(final);
    });
  });

  it('does not follow the anchor when its ancestor scrolls', async () => {
    const screen = await render(PopoverPositionerHost, {
      scenario: 'disable-anchor-tracking',
      triggerStyle,
      popupStyle,
    });

    const scroller = screen.getByTestId('scroller').element() as HTMLElement;
    const trigger = screen.getByTestId('trigger').element() as HTMLElement;
    const positioner = screen.getByTestId('positioner').element() as HTMLElement;

    await vi.waitFor(() => {
      expect(positioner.style.transform).toContain('translate(');
    });

    const initialTriggerY = trigger.getBoundingClientRect().y;
    const initialPositionerY = positioner.getBoundingClientRect().y;

    scroller.scrollTop = 20;
    await waitSingleFrame();
    await waitSingleFrame();

    expect(trigger.getBoundingClientRect().y).toBe(initialTriggerY - 20);
    expect(positioner.getBoundingClientRect().y).toBe(initialPositionerY);
  });

  it('observes a custom anchor for keepMounted auto-updates', async () => {
    const originalResizeObserver = window.ResizeObserver;
    const observedElements: Element[] = [];

    class TestResizeObserver {
      observe(element: Element) {
        observedElements.push(element);
      }
      unobserve() {}
      disconnect() {}
    }

    window.ResizeObserver = TestResizeObserver as typeof ResizeObserver;

    try {
      const screen = await render(PopoverPositionerHost, { scenario: 'custom-anchor' });
      const anchor = screen.getByTestId('custom-anchor').element() as HTMLElement;

      await vi.waitFor(() => {
        expect(observedElements).toContain(anchor);
      });
    } finally {
      window.ResizeObserver = originalResizeObserver;
    }
  });

  it('remains anchored to the trigger when closing from a tooltip trigger close', async () => {
    const screen = await render(PopoverPositionerHost, { scenario: 'tooltip-close' });
    const positioner = screen.getByTestId('positioner').element() as HTMLElement;

    await vi.waitFor(() => {
      expect(positioner.style.transform).toContain('translate(');
    });

    const initialRect = positioner.getBoundingClientRect();

    await screen.getByRole('button', { name: 'Close' }).click();
    await waitSingleFrame();
    await waitSingleFrame();

    await vi.waitFor(() => {
      expect(screen.getByTestId('popup').element()).toHaveAttribute('data-ending-style');
    });

    const closingRect = positioner.getBoundingClientRect();
    expect(Math.abs(closingRect.x - initialRect.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(closingRect.y - initialRect.y)).toBeLessThanOrEqual(1);
  });

  describe('transform origin', () => {
    function getTransformOrigin() {
      const pos = document.querySelector('[data-testid="positioner"]') as HTMLElement;
      return pos.style.getPropertyValue('--transform-origin');
    }

    it('points to the anchor center for center alignment', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe(`${popupWidth / 2}px 0px`);
      });
    });

    it('points to the popup start edge for start alignment', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'start' },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('0% 0px');
      });
    });

    it('points to the popup logical start edge for start alignment in RTL', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        rtl: true,
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'start', dir: 'rtl' },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('100% 0px');
      });
    });

    it('uses the floating element direction for RTL alignment', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'start', dir: 'rtl' },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('100% 0px');
      });
    });

    it('points to the popup end edge for end alignment', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'end' },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('100% 0px');
      });
    });

    it('points to the popup logical end edge for end alignment in RTL', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        rtl: true,
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'end', dir: 'rtl' },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('0% 0px');
      });
    });

    it('places the side coordinate first for horizontal sides', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { side: 'right', align: 'start' },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('0px 0%');
      });
    });

    it('points to the popup end edge for horizontal end alignment', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', left: 200, top: 50 },
        popupStyle,
        positionerProps: { side: 'left', align: 'end', sideOffset: 7 },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('calc(100% + 7px) 100%');
      });
    });

    it('accounts for sideOffset', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'start', sideOffset: 7 },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('0% -7px');
      });
    });

    it('accounts for sideOffset on top side', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', left: 50, top: 200 },
        popupStyle,
        positionerProps: { align: 'start', side: 'top', sideOffset: 7 },
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe('0% calc(100% + 7px)');
      });
    });

    it('keeps the popup start edge as the origin with alignOffset', async () => {
      const alignOffset = 7;
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'start', alignOffset },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        const anchorRect = trigger.getBoundingClientRect();
        const positionerRect = positioner.getBoundingClientRect();
        expect(positionerRect.left - anchorRect.left).toBe(alignOffset);
        expect(getTransformOrigin()).toBe('0% 0px');
      });
    });

    it('does not let the virtual arrow displace the popup on a narrow anchor', async () => {
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { width: 2, height: 20, position: 'fixed', left: 50, top: 50 },
        popupStyle,
        positionerProps: { align: 'start', arrowPadding: 20 },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        expect(positioner.getBoundingClientRect().left).toBe(trigger.getBoundingClientRect().left);
        expect(getTransformOrigin()).toBe('0% 0px');
      });
    });

    it('points to the flipped edge when the alignment flips', async () => {
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', top: 50, right: 4 },
        popupStyle: { ...popupStyle, width: 240 },
        positionerProps: { align: 'start', collisionAvoidance: { align: 'flip' } },
      });

      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        expect(positioner.getAttribute('data-align')).toBe('end');
        expect(getTransformOrigin()).toBe('100% 0px');
      });
    });

    it('keeps the popup start edge as the origin for a 1px cross-axis shift', async () => {
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: {
          ...triggerStyle,
          position: 'fixed',
          left: `calc(100vw - ${popupWidth - 1}px)`,
          top: 50,
        },
        popupStyle,
        positionerProps: {
          align: 'start',
          collisionAvoidance: { align: 'shift' },
          collisionPadding: 0,
        },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        const anchorRect = trigger.getBoundingClientRect();
        const positionerRect = positioner.getBoundingClientRect();
        expect(Math.round(positionerRect.left - anchorRect.left)).toBe(-1);
        expect(getTransformOrigin()).toBe('0% 0px');
      });
    });

    it('points to the anchor center when start alignment is shifted on the cross axis', async () => {
      const shiftedPopupWidth = 240;
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', top: 50, right: 10 },
        popupStyle: { ...popupStyle, width: shiftedPopupWidth },
        positionerProps: { align: 'start', collisionAvoidance: { align: 'shift' } },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        const anchorRect = trigger.getBoundingClientRect();
        const positionerRect = positioner.getBoundingClientRect();
        expect(positionerRect.left).toBeLessThan(anchorRect.left);
        expect(getTransformOrigin()).toBe(
          `${anchorRect.x + anchorWidth / 2 - positionerRect.x}px 0px`,
        );
      });
    });

    it('points to the anchor center when end alignment is shifted on the cross axis', async () => {
      const shiftedPopupWidth = 240;
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', left: 10, top: 50 },
        popupStyle: { ...popupStyle, width: shiftedPopupWidth },
        positionerProps: { align: 'end', collisionAvoidance: { align: 'shift' } },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        const anchorRect = trigger.getBoundingClientRect();
        const positionerRect = positioner.getBoundingClientRect();
        expect(positionerRect.right).toBeGreaterThan(anchorRect.right);
        expect(getTransformOrigin()).toBe(
          `${anchorRect.x + anchorWidth / 2 - positionerRect.x}px 0px`,
        );
      });
    });

    it('points to the anchor center when horizontal alignment is shifted on the cross axis', async () => {
      const shiftedPopupHeight = 120;
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', left: 50, bottom: 10 },
        popupStyle: { ...popupStyle, height: shiftedPopupHeight },
        positionerProps: { side: 'right', align: 'start', collisionAvoidance: { align: 'shift' } },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        const anchorRect = trigger.getBoundingClientRect();
        const positionerRect = positioner.getBoundingClientRect();
        expect(positionerRect.top).toBeLessThan(anchorRect.top);
        expect(getTransformOrigin()).toBe(
          `0px ${anchorRect.y + anchorHeight / 2 - positionerRect.y}px`,
        );
      });
    });

    it('points to the arrow when present regardless of alignment', async () => {
      await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, margin: 50 },
        popupStyle,
        positionerProps: { align: 'start' },
        showArrow: true,
        arrowSize: 10,
      });

      await vi.waitFor(() => {
        expect(getTransformOrigin()).toBe(`${anchorWidth / 2}px 0px`);
      });
    });

    it('points to the anchor center when the popup is shifted to overlap the anchor', async () => {
      const screen = await render(PopoverPositionerHost, {
        scenario: 'transform-origin',
        triggerStyle: { ...triggerStyle, position: 'fixed', left: 50, bottom: 10 },
        popupStyle,
        positionerProps: { collisionAvoidance: { side: 'shift' } },
      });

      const trigger = screen.getByText('Trigger').element() as HTMLElement;
      const positioner = screen.getByTestId('positioner').element() as HTMLElement;

      await vi.waitFor(() => {
        const anchorRect = trigger.getBoundingClientRect();
        const positionerRect = positioner.getBoundingClientRect();
        expect(positionerRect.top).toBeLessThan(anchorRect.bottom);
        expect(getTransformOrigin()).toBe(
          `${popupWidth / 2}px ${anchorRect.y + anchorHeight / 2 - positionerRect.y}px`,
        );
      });
    });
  });
});
