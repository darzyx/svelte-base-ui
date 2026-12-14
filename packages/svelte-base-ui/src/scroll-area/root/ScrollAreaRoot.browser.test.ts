import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ScrollAreaRootHost from './__fixtures__/ScrollAreaRootHost.svelte';

const VIEWPORT_SIZE = 200;
const SCROLLABLE_CONTENT_SIZE = 1000;

function getAttributeFlags(element: Element, names: string[]) {
  return Object.fromEntries(names.map((name) => [name, element.hasAttribute(name)]));
}

async function withMockResizeObserver(run: (notifyResizeObserver: () => void) => Promise<void>) {
  const originalResizeObserver = window.ResizeObserver;
  const observers = new Set<ResizeObserverMock>();

  class ResizeObserverMock implements ResizeObserver {
    callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
    }

    observe() {
      observers.add(this);
    }

    unobserve() {}

    disconnect() {
      observers.delete(this);
    }

    takeRecords() {
      return [];
    }
  }

  window.ResizeObserver = ResizeObserverMock;

  try {
    await run(() => {
      expect(observers.size).toBeGreaterThan(0);
      observers.forEach((observer) => observer.callback([], observer));
    });
  } finally {
    window.ResizeObserver = originalResizeObserver;
  }
}

describe('<ScrollArea.Root /> (browser)', () => {
  describe('sizing', () => {
    it('recomputes thumb size when becoming visible without requiring scroll', async () => {
      const { getByRole, getByTestId } = await render(ScrollAreaRootHost, {
        mode: 'hidden-to-visible',
      });

      await userEvent.click(getByRole('button', { name: 'show' }));

      await expect.poll(() => getByTestId('vertical-thumb').query()).not.toBeNull();
      const verticalThumb = getByTestId('vertical-thumb').element() as HTMLElement;

      await expect
        .poll(() => getComputedStyle(verticalThumb).getPropertyValue('--scroll-area-thumb-height'))
        .not.toBe('0px');
    });

    it('shows scrollbars after mount compute before the first ResizeObserver measurement', async () => {
      await withMockResizeObserver(async (notifyResizeObserver) => {
        const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'mount-compute' });

        await expect.poll(() => getByTestId('vertical-scrollbar').query()).not.toBeNull();
        const verticalScrollbar = getByTestId('vertical-scrollbar').element() as HTMLElement;

        await expect
          .poll(() => getComputedStyle(verticalScrollbar).visibility)
          .toBe('visible');

        notifyResizeObserver();

        await expect
          .poll(() => getComputedStyle(verticalScrollbar).visibility)
          .toBe('visible');
      });
    });

    it('shows keepMounted scrollbar track and thumb after mount compute', async () => {
      await withMockResizeObserver(async (notifyResizeObserver) => {
        const { getByTestId } = await render(ScrollAreaRootHost, {
          mode: 'mount-compute-keep-mounted',
        });

        const verticalScrollbar = getByTestId('vertical-scrollbar').element() as HTMLElement;
        const verticalThumb = getByTestId('vertical-thumb').element() as HTMLElement;

        await expect
          .poll(() => getComputedStyle(verticalScrollbar).visibility)
          .toBe('visible');
        await expect.poll(() => getComputedStyle(verticalThumb).visibility).toBe('visible');

        notifyResizeObserver();

        await expect
          .poll(() => getComputedStyle(verticalScrollbar).visibility)
          .toBe('visible');
        await expect.poll(() => getComputedStyle(verticalThumb).visibility).toBe('visible');
      });
    });

    it('recomputes corner size when content starts overflowing', async () => {
      await withMockResizeObserver(async (notifyResizeObserver) => {
        const { getByTestId, rerender } = await render(ScrollAreaRootHost, {
          mode: 'corner-growth',
          contentSize: VIEWPORT_SIZE / 2,
        });

        notifyResizeObserver();
        await Promise.resolve();

        expect(getByTestId('corner').query()).toBe(null);

        await rerender({
          mode: 'corner-growth',
          contentSize: SCROLLABLE_CONTENT_SIZE,
        });

        notifyResizeObserver();

        await expect.poll(() => getByTestId('corner').query()?.style.width).toBe('11px');
        await expect.poll(() => getByTestId('corner').query()?.style.height).toBe('13px');
      });
    });

    it('clears corner, overflow attributes, and metrics when content stops overflowing', async () => {
      await withMockResizeObserver(async (notifyResizeObserver) => {
        const { getByRole, getByTestId } = await render(ScrollAreaRootHost, {
          mode: 'corner-shrink',
        });

        const root = getByTestId('root');
        const viewport = getByTestId('viewport').element() as HTMLElement;

        await expect.element(root).toHaveAttribute('data-has-overflow-x');
        await expect.element(root).toHaveAttribute('data-has-overflow-y');
        expect(getByTestId('corner').query()).not.toBeNull();
        expect(viewport.style.getPropertyValue('--scroll-area-overflow-x-end')).not.toBe('0px');
        expect(viewport.style.getPropertyValue('--scroll-area-overflow-y-end')).not.toBe('0px');

        await userEvent.click(getByRole('button', { name: 'shrink' }));
        notifyResizeObserver();

        await expect.element(root).not.toHaveAttribute('data-has-overflow-x');
        await expect.element(root).not.toHaveAttribute('data-has-overflow-y');
        expect(getByTestId('corner').query()).toBe(null);
        expect(viewport.style.getPropertyValue('--scroll-area-overflow-x-start')).toBe('0px');
        expect(viewport.style.getPropertyValue('--scroll-area-overflow-x-end')).toBe('0px');
        expect(viewport.style.getPropertyValue('--scroll-area-overflow-y-start')).toBe('0px');
        expect(viewport.style.getPropertyValue('--scroll-area-overflow-y-end')).toBe('0px');
      });
    });

    it('should correctly set thumb height and width based on scrollable content', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'thumb-size' });

      await expect.poll(() => getByTestId('vertical-thumb').query()).not.toBeNull();
      await expect.poll(() => getByTestId('horizontal-thumb').query()).not.toBeNull();

      const verticalThumb = getByTestId('vertical-thumb').element() as HTMLElement;
      const horizontalThumb = getByTestId('horizontal-thumb').element() as HTMLElement;
      const expectedThumbSize = `${(VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE) * VIEWPORT_SIZE}px`;

      await expect
        .poll(() => getComputedStyle(verticalThumb).getPropertyValue('--scroll-area-thumb-height'))
        .toBe(expectedThumbSize);
      await expect
        .poll(() => getComputedStyle(horizontalThumb).getPropertyValue('--scroll-area-thumb-width'))
        .toBe(expectedThumbSize);
    });

    it('should not add padding for overlay scrollbars', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'overlay-no-padding' });

      const contentWrapper = getByTestId('viewport').element().firstElementChild!;
      const style = getComputedStyle(contentWrapper);

      expect(style.paddingLeft).toBe('0px');
      expect(style.paddingRight).toBe('0px');
      expect(style.paddingBottom).toBe('0px');
    });

    it('accounts for scrollbar padding', async () => {
      const PADDING = 8;
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'scrollbar-padding' });

      await expect.poll(() => getByTestId('vertical-thumb').query()).not.toBeNull();
      await expect.poll(() => getByTestId('horizontal-thumb').query()).not.toBeNull();

      const verticalThumb = getByTestId('vertical-thumb').element() as HTMLElement;
      const horizontalThumb = getByTestId('horizontal-thumb').element() as HTMLElement;
      const expectedThumbSize = `${(VIEWPORT_SIZE - PADDING * 2) * (VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE)}px`;

      await expect
        .poll(() => getComputedStyle(verticalThumb).getPropertyValue('--scroll-area-thumb-height'))
        .toBe(expectedThumbSize);
      await expect
        .poll(() => getComputedStyle(horizontalThumb).getPropertyValue('--scroll-area-thumb-width'))
        .toBe(expectedThumbSize);
    });

    it('accounts for scrollbar margin', async () => {
      const margin = 11;
      const viewportSize = 390;
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'scrollbar-margin' });

      await expect.poll(() => getByTestId('vertical-thumb').query()).not.toBeNull();
      await expect.poll(() => getByTestId('horizontal-thumb').query()).not.toBeNull();

      const verticalThumb = getByTestId('vertical-thumb').element() as HTMLElement;
      const horizontalThumb = getByTestId('horizontal-thumb').element() as HTMLElement;
      const expectedThumbSize = `${(viewportSize - margin * 2) * (viewportSize / SCROLLABLE_CONTENT_SIZE)}px`;

      await expect
        .poll(() => getComputedStyle(verticalThumb).getPropertyValue('--scroll-area-thumb-height'))
        .toBe(expectedThumbSize);
      await expect
        .poll(() => getComputedStyle(horizontalThumb).getPropertyValue('--scroll-area-thumb-width'))
        .toBe(expectedThumbSize);
    });

    it('accounts for thumb margin', async () => {
      const MARGIN = 8;
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'thumb-margin' });

      await expect.poll(() => getByTestId('vertical-thumb').query()).not.toBeNull();
      await expect.poll(() => getByTestId('horizontal-thumb').query()).not.toBeNull();

      const verticalThumb = getByTestId('vertical-thumb').element() as HTMLElement;
      const horizontalThumb = getByTestId('horizontal-thumb').element() as HTMLElement;
      const expectedThumbSize = `${(VIEWPORT_SIZE - MARGIN * 2) * (VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE)}px`;

      await expect
        .poll(() => getComputedStyle(verticalThumb).getPropertyValue('--scroll-area-thumb-height'))
        .toBe(expectedThumbSize);
      await expect
        .poll(() => getComputedStyle(horizontalThumb).getPropertyValue('--scroll-area-thumb-width'))
        .toBe(expectedThumbSize);
    });
  });

  describe('overflow data attributes', () => {
    it('recomputes horizontal overflow edges when direction changes', async () => {
      const { getByTestId, rerender } = await render(ScrollAreaRootHost, {
        mode: 'direction-change',
        direction: 'ltr',
      });

      const root = getByTestId('root').element() as HTMLElement;
      const viewport = getByTestId('viewport').element() as HTMLElement;

      await expect.element(root).toHaveAttribute('data-has-overflow-x');

      const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
      viewport.scrollLeft = maxScrollLeft / 2;
      viewport.dispatchEvent(new Event('scroll'));

      const xEdges = ['data-overflow-x-start', 'data-overflow-x-end'];

      await expect
        .poll(() => getAttributeFlags(root, xEdges))
        .toEqual({
          'data-overflow-x-start': true,
          'data-overflow-x-end': true,
        });

      await rerender({ mode: 'direction-change', direction: 'rtl' });

      viewport.scrollLeft = -maxScrollLeft;
      viewport.dispatchEvent(new Event('scroll'));

      await expect
        .poll(() => getAttributeFlags(root, xEdges))
        .toEqual({
          'data-overflow-x-start': true,
          'data-overflow-x-end': false,
        });
    });

    it('measures content mounted after the viewport initial measurement', async () => {
      const { getByText, getByTestId } = await render(ScrollAreaRootHost, { mode: 'late-content' });

      const root = getByTestId('root');
      const viewport = getByTestId('viewport');

      await expect.element(root).not.toHaveAttribute('data-has-overflow-y');
      await expect.element(viewport).toHaveAttribute('tabindex', '-1');

      await userEvent.click(getByText('show'));

      await expect.element(root).toHaveAttribute('data-has-overflow-x');
      await expect.element(root).toHaveAttribute('data-has-overflow-y');
      await expect.element(viewport).toHaveAttribute('tabindex', '0');
    });

    it('applies data attributes on root, viewport and scrollbars based on overflow and edges', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'overflow-attrs' });

      const root = getByTestId('root').element() as HTMLElement;
      const viewport = getByTestId('viewport').element() as HTMLElement;
      const content = getByTestId('content').element() as HTMLElement;

      await expect.poll(() => getByTestId('scrollbar-vertical').query()).not.toBeNull();
      await expect.poll(() => getByTestId('scrollbar-horizontal').query()).not.toBeNull();
      const vScrollbar = getByTestId('scrollbar-vertical').element() as HTMLElement;
      const hScrollbar = getByTestId('scrollbar-horizontal').element() as HTMLElement;

      const allAttributes = [
        'data-has-overflow-x',
        'data-has-overflow-y',
        'data-overflow-x-start',
        'data-overflow-x-end',
        'data-overflow-y-start',
        'data-overflow-y-end',
      ];
      const atStart = {
        'data-has-overflow-x': true,
        'data-has-overflow-y': true,
        'data-overflow-x-start': false,
        'data-overflow-x-end': true,
        'data-overflow-y-start': false,
        'data-overflow-y-end': true,
      };

      await expect
        .poll(() => ({
          root: getAttributeFlags(root, allAttributes),
          viewport: getAttributeFlags(viewport, allAttributes),
          content: getAttributeFlags(content, allAttributes),
          vScrollbar: getAttributeFlags(vScrollbar, [
            'data-has-overflow-y',
            'data-overflow-y-start',
            'data-overflow-y-end',
          ]),
          hScrollbar: getAttributeFlags(hScrollbar, [
            'data-has-overflow-x',
            'data-overflow-x-start',
            'data-overflow-x-end',
          ]),
        }))
        .toEqual({
          root: atStart,
          viewport: atStart,
          content: atStart,
          vScrollbar: {
            'data-has-overflow-y': true,
            'data-overflow-y-start': false,
            'data-overflow-y-end': true,
          },
          hScrollbar: {
            'data-has-overflow-x': true,
            'data-overflow-x-start': false,
            'data-overflow-x-end': true,
          },
        });

      const halfY = (viewport.scrollHeight - viewport.clientHeight) / 2;
      const halfX = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = halfY;
      viewport.scrollLeft = halfX;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(root).toHaveAttribute('data-overflow-y-start');
      await expect.element(root).toHaveAttribute('data-overflow-y-end');
      await expect.element(root).toHaveAttribute('data-overflow-x-start');
      await expect.element(root).toHaveAttribute('data-overflow-x-end');

      await expect.element(viewport).toHaveAttribute('data-overflow-y-start');
      await expect.element(viewport).toHaveAttribute('data-overflow-y-end');
      await expect.element(viewport).toHaveAttribute('data-overflow-x-start');
      await expect.element(viewport).toHaveAttribute('data-overflow-x-end');
      await expect.element(content).toHaveAttribute('data-overflow-y-start');
      await expect.element(content).toHaveAttribute('data-overflow-y-end');
      await expect.element(content).toHaveAttribute('data-overflow-x-start');
      await expect.element(content).toHaveAttribute('data-overflow-x-end');

      await expect.element(vScrollbar).toHaveAttribute('data-overflow-y-start');
      await expect.element(vScrollbar).toHaveAttribute('data-overflow-y-end');
      await expect.element(hScrollbar).toHaveAttribute('data-overflow-x-start');
      await expect.element(hScrollbar).toHaveAttribute('data-overflow-x-end');

      viewport.scrollTop = viewport.scrollHeight - viewport.clientHeight;
      viewport.scrollLeft = viewport.scrollWidth - viewport.clientWidth;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(root).toHaveAttribute('data-overflow-y-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(root).toHaveAttribute('data-overflow-x-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-x-end');

      await expect.element(viewport).toHaveAttribute('data-overflow-y-start');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(viewport).toHaveAttribute('data-overflow-x-start');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-x-end');
      await expect.element(content).toHaveAttribute('data-overflow-y-start');
      await expect.element(content).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(content).toHaveAttribute('data-overflow-x-start');
      await expect.element(content).not.toHaveAttribute('data-overflow-x-end');

      await expect.element(vScrollbar).toHaveAttribute('data-overflow-y-start');
      await expect.element(vScrollbar).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(hScrollbar).toHaveAttribute('data-overflow-x-start');
      await expect.element(hScrollbar).not.toHaveAttribute('data-overflow-x-end');
    });

    it('treats near-edge scroll offsets as fully scrolled', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'overflow-attrs' });

      const root = getByTestId('root');
      const viewport = getByTestId('viewport').element() as HTMLElement;

      const maxScrollTop = viewport.scrollHeight - viewport.clientHeight;
      const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;

      viewport.scrollTop = maxScrollTop - 0.5;
      viewport.scrollLeft = maxScrollLeft - 0.5;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(root).toHaveAttribute('data-overflow-y-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(root).toHaveAttribute('data-overflow-x-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-x-end');
    });

    it('respects overflowEdgeThreshold and exposes scroll metrics', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, {
        mode: 'overflow-threshold',
        overflowEdgeThreshold: { xStart: 20, yStart: 5 },
      });

      const viewport = getByTestId('viewport').element() as HTMLElement;

      viewport.scrollLeft = 15;
      viewport.scrollTop = 7;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(viewport).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(viewport).toHaveAttribute('data-overflow-y-start');

      viewport.scrollLeft = 35;
      viewport.scrollTop = 7;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(viewport).toHaveAttribute('data-overflow-x-start');

      const startPx = viewport.style.getPropertyValue('--scroll-area-overflow-x-start');
      expect(startPx).toBe('35px');

      const horizontalEndPx = viewport.style.getPropertyValue('--scroll-area-overflow-x-end');
      expect(horizontalEndPx).not.toBe('');
      expect(horizontalEndPx).not.toBe('0px');
    });

    it('applies numeric overflowEdgeThreshold to every edge', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, {
        mode: 'overflow-threshold',
        overflowEdgeThreshold: 20,
      });

      const viewport = getByTestId('viewport').element() as HTMLElement;

      await expect.element(viewport).toHaveAttribute('data-has-overflow-x');

      viewport.scrollLeft = 15;
      viewport.scrollTop = 15;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(viewport).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-y-start');
      await expect.element(viewport).toHaveAttribute('data-overflow-x-end');
      await expect.element(viewport).toHaveAttribute('data-overflow-y-end');

      viewport.scrollLeft = viewport.scrollWidth - viewport.clientWidth - 15;
      viewport.scrollTop = viewport.scrollHeight - viewport.clientHeight - 15;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(viewport).toHaveAttribute('data-overflow-x-start');
      await expect.element(viewport).toHaveAttribute('data-overflow-y-start');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-x-end');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-y-end');
    });

    it('recomputes overflow edges when overflowEdgeThreshold changes', async () => {
      const { getByTestId, rerender } = await render(ScrollAreaRootHost, {
        mode: 'overflow-threshold',
        overflowEdgeThreshold: { yStart: 5 },
      });

      const viewport = getByTestId('viewport').element() as HTMLElement;

      viewport.scrollTop = 10;
      viewport.dispatchEvent(new Event('scroll'));
      await expect.element(viewport).toHaveAttribute('data-overflow-y-start');

      await rerender({
        mode: 'overflow-threshold',
        overflowEdgeThreshold: { yStart: 20 },
      });
      await expect.element(viewport).not.toHaveAttribute('data-overflow-y-start');
    });

    it('does not add state attributes when content does not overflow', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'no-overflow' });

      const root = getByTestId('root');
      const viewport = getByTestId('viewport');
      const content = getByTestId('content');
      const vScrollbar = getByTestId('scrollbar-vertical');
      const hScrollbar = getByTestId('scrollbar-horizontal');

      await expect.element(root).not.toHaveAttribute('data-has-overflow-x');
      await expect.element(root).not.toHaveAttribute('data-has-overflow-y');
      await expect.element(root).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-x-end');
      await expect.element(root).not.toHaveAttribute('data-overflow-y-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-y-end');

      await expect.element(viewport).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-x-end');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-y-start');
      await expect.element(viewport).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(content).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(content).not.toHaveAttribute('data-overflow-x-end');
      await expect.element(content).not.toHaveAttribute('data-overflow-y-start');
      await expect.element(content).not.toHaveAttribute('data-overflow-y-end');

      await expect.element(vScrollbar).not.toHaveAttribute('data-overflow-y-start');
      await expect.element(vScrollbar).not.toHaveAttribute('data-overflow-y-end');
      await expect.element(hScrollbar).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(hScrollbar).not.toHaveAttribute('data-overflow-x-end');
    });

    it('correctly handles RTL', async () => {
      const { getByTestId } = await render(ScrollAreaRootHost, { mode: 'rtl' });

      const root = getByTestId('root');
      const viewport = getByTestId('viewport').element() as HTMLElement;

      const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
      viewport.scrollLeft = 0;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(root).toHaveAttribute('data-has-overflow-x');
      await expect.element(root).not.toHaveAttribute('data-overflow-x-start');
      await expect.element(root).toHaveAttribute('data-overflow-x-end');

      viewport.scrollLeft = -maxScrollLeft / 2;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(root).toHaveAttribute('data-overflow-x-start');
      await expect.element(root).toHaveAttribute('data-overflow-x-end');

      viewport.scrollLeft = -maxScrollLeft;
      viewport.dispatchEvent(new Event('scroll'));

      await expect.element(root).toHaveAttribute('data-overflow-x-start');
      await expect.element(root).not.toHaveAttribute('data-overflow-x-end');
    });
  });

  describe('context stability', () => {
    it('does not re-render parts on scroll when the corner size is unchanged', async () => {
      let commitCount = 0;

      const { getByTestId } = await render(ScrollAreaRootHost, {
        mode: 'context-stability',
        onProbeCommit: () => {
          commitCount += 1;
        },
      });

      const viewport = getByTestId('viewport').element() as HTMLElement;

      await expect.poll(() => getByTestId('corner').query()?.style.width).toBe('10px');
      await Promise.resolve();
      await Promise.resolve();

      const countBeforeScroll = commitCount;

      for (let i = 0; i < 3; i += 1) {
        viewport.scrollTop = 0;
        viewport.scrollLeft = 0;
        viewport.dispatchEvent(new Event('scroll'));
      }

      await Promise.resolve();
      expect(commitCount).toBe(countBeforeScroll);
    });
  });
});
