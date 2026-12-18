import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CDPSession } from '@vitest/browser-playwright';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { ownerDocument } from '../../utils/owner.js';
import { platform } from '../../utils/platform/index.js';
import ScrollAreaViewportHost from './__fixtures__/ScrollAreaViewportHost.svelte';

function waitSingleFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

describe('<ScrollArea.Viewport /> (browser)', () => {
  describe('without the Web Animations API', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('does not throw after mount', async () => {
      vi.useFakeTimers();

      await render(ScrollAreaViewportHost, {
        mode: 'without-waapi',
        onViewportAttach: (node: HTMLElement) => {
          Object.defineProperties(node, {
            getAnimations: { configurable: true, value: undefined },
          });
        },
      });

      expect(() => vi.runAllTimers()).not.toThrow();
    });
  });

  describe('viewport hidden at mount', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('reads no viewport layout inside a content-visibility: hidden parent and measures once it is revealed', async () => {
      // Reading layout inside a skipped subtree forces the browser to lay it out.
      const scrollHeightGetter = vi.spyOn(Element.prototype, 'scrollHeight', 'get');
      const clientHeightGetter = vi.spyOn(Element.prototype, 'clientHeight', 'get');

      const screen = await render(ScrollAreaViewportHost, {
        mode: 'content-visibility-hidden',
      });
      await waitSingleFrame();

      const viewport = screen.getByTestId('viewport').element() as HTMLElement;
      const viewportReads = () =>
        [...scrollHeightGetter.mock.contexts, ...clientHeightGetter.mock.contexts].filter(
          (element) => element === viewport,
        ).length;

      expect(viewportReads()).toBe(0);
      await expect
        .element(screen.getByTestId('viewport'))
        .not.toHaveAttribute('data-has-overflow-y');
      expect(screen.getByTestId('scrollbar').query()).toBe(null);

      (screen.getByTestId('container').element() as HTMLElement).style.contentVisibility =
        'visible';

      await expect.element(screen.getByTestId('viewport')).toHaveAttribute('data-has-overflow-y');
      expect(viewportReads()).toBeGreaterThan(0);
      await expect.element(screen.getByTestId('scrollbar')).toBeVisible();
    });
  });

  describe('subtree animations', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.skipIf(!platform.engine.blink)(
      'releases a completed animation target while another animation is paused',
      async () => {
        const { cdp } = await import('vitest/browser');
        const session = cdp() as CDPSession;
        let targetRef: WeakRef<HTMLDivElement> | undefined;
        let animationsRead = false;

        const { getByTestId } = await render(ScrollAreaViewportHost, {
          mode: 'subtree-anim-gc',
          onViewportAttach: (node: HTMLElement) => {
            if (node.firstElementChild) {
              return;
            }

            const target = ownerDocument(node).createElement('div');
            const pausedTarget = ownerDocument(node).createElement('div');
            node.append(target, pausedTarget);
            targetRef = new WeakRef(target);

            for (const element of [target, pausedTarget]) {
              element.animate({ opacity: [0, 1] }, { duration: 1000, fill: 'forwards' }).pause();
            }

            const getAnimations = node.getAnimations.bind(node);
            node.getAnimations = (options?: GetAnimationsOptions) => {
              animationsRead = true;
              return getAnimations(options);
            };
          },
        });

        await expect.poll(() => animationsRead).toBe(true);

        const viewport = getByTestId('viewport').element() as HTMLElement;
        viewport.firstElementChild!.getAnimations()[0].finish();
        await Promise.resolve();
        await Promise.resolve();
        viewport.firstElementChild!.remove();
        await waitSingleFrame();

        await session.send('HeapProfiler.collectGarbage');

        expect(targetRef!.deref()).toBeUndefined();
        expect(viewport.firstElementChild!.getAnimations()[0].playState).toBe('paused');
      },
    );

    it.each([
      ['no infinite animation', undefined],
      ['infinite iterations', { iterations: Infinity }],
      ['infinite duration', { duration: Infinity, iterations: 1 }],
    ] as const)(
      'recomputes overflow after a subtree animation finishes with %s',
      async (_description, infiniteTiming) => {
        vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => {});
        let scrollWidth = 100;
        let resolveAnimation: () => void = () => {};
        const finished = new Promise<void>((resolve) => {
          resolveAnimation = resolve;
        });
        const getAnimations = vi.fn(
          () =>
            [
              { finished },
              ...(infiniteTiming
                ? [
                    {
                      finished: new Promise<void>(() => {}),
                      effect: { getTiming: () => infiniteTiming },
                    },
                  ]
                : []),
            ] as unknown as Animation[],
        );

        const { getByTestId } = await render(ScrollAreaViewportHost, {
          mode: 'subtree-anim-finish',
          onViewportAttach: (node: HTMLElement) => {
            Object.defineProperties(node, {
              clientHeight: { configurable: true, value: 100 },
              clientWidth: { configurable: true, value: 100 },
              scrollHeight: { configurable: true, value: 100 },
              scrollWidth: { configurable: true, get: () => scrollWidth },
              getAnimations: { configurable: true, value: getAnimations },
            });
          },
        });

        const root = getByTestId('root');
        await expect.poll(() => getAnimations.mock.calls.length).toBeGreaterThan(0);
        await expect.element(root).not.toHaveAttribute('data-has-overflow-x');

        scrollWidth = 1000;
        resolveAnimation();
        await finished;

        await expect.element(root).toHaveAttribute('data-has-overflow-x');
      },
    );

    it('ignores an animation finishing after its viewport unmounts', async () => {
      let resolveAnimation: () => void = () => {};
      const finished = new Promise<void>((resolve) => {
        resolveAnimation = resolve;
      });
      const getAnimations = vi.fn(() => [{ finished }] as unknown as Animation[]);

      const { getByRole, getByTestId } = await render(ScrollAreaViewportHost, {
        mode: 'subtree-anim-unmount',
        onViewportAttach: (node: HTMLElement) => {
          Object.defineProperty(node, 'getAnimations', {
            configurable: true,
            value: getAnimations,
          });
        },
      });

      await expect.poll(() => getAnimations.mock.calls.length).toBeGreaterThan(0);

      await userEvent.click(getByRole('button', { name: 'unmount' }));
      expect(getByTestId('viewport').query()).toBe(null);

      resolveAnimation();
      await finished;
      await Promise.resolve();
    });
  });

  describe('overflow data attributes (viewport)', () => {
    it('applies data attributes on viewport', async () => {
      const { getByTestId } = await render(ScrollAreaViewportHost, { mode: 'overflow-attrs' });

      const viewport = getByTestId('viewport').element() as HTMLElement;

      await expect
        .poll(() => ({
          hasOverflowX: viewport.hasAttribute('data-has-overflow-x'),
          hasOverflowY: viewport.hasAttribute('data-has-overflow-y'),
          overflowXStart: viewport.hasAttribute('data-overflow-x-start'),
          overflowXEnd: viewport.hasAttribute('data-overflow-x-end'),
          overflowYStart: viewport.hasAttribute('data-overflow-y-start'),
          overflowYEnd: viewport.hasAttribute('data-overflow-y-end'),
        }))
        .toEqual({
          hasOverflowX: true,
          hasOverflowY: true,
          overflowXStart: false,
          overflowXEnd: true,
          overflowYStart: false,
          overflowYEnd: true,
        });
    });
  });

  describe('overscroll feedback', () => {
    const VIEWPORT_SIZE = 200;
    const CONTENT_SIZE = 1000;
    const MAX_SCROLL = CONTENT_SIZE - VIEWPORT_SIZE;

    async function renderScrollArea(
      orientation: 'vertical' | 'horizontal',
      direction: 'ltr' | 'rtl' = 'ltr',
    ) {
      const { getByTestId } = await render(ScrollAreaViewportHost, {
        mode: 'overscroll',
        orientation,
        direction,
      });

      const viewport = getByTestId('viewport').element() as HTMLDivElement;
      const scrollbar = getByTestId('scrollbar').element() as HTMLElement;
      const thumb = getByTestId('thumb').element() as HTMLElement;
      const axis = orientation === 'vertical' ? 'height' : 'width';
      await expect.poll(() => thumb.getBoundingClientRect()[axis]).toBeGreaterThan(0);

      return { viewport, scrollbar, thumb };
    }

    function overscroll(viewport: HTMLDivElement, prop: 'scrollTop' | 'scrollLeft', value: number) {
      Object.defineProperty(viewport, prop, { configurable: true, get: () => value });
      viewport.dispatchEvent(new Event('scroll'));
    }

    it('shrinks and pins the thumb to the start edge while overscrolling past the top', async () => {
      const { viewport, scrollbar, thumb } = await renderScrollArea('vertical');

      const restingHeight = thumb.getBoundingClientRect().height;

      overscroll(viewport, 'scrollTop', -50);

      await expect.poll(() => thumb.getBoundingClientRect().height).toBeLessThan(restingHeight);
      expect(thumb.getBoundingClientRect().height).toBeGreaterThan(restingHeight * 0.9);
      expect(thumb.getBoundingClientRect().top).toBeCloseTo(
        scrollbar.getBoundingClientRect().top,
        0,
      );
    });

    it('shrinks and pins the thumb to the end edge while overscrolling past the bottom', async () => {
      const { viewport, scrollbar, thumb } = await renderScrollArea('vertical');

      const restingHeight = thumb.getBoundingClientRect().height;

      overscroll(viewport, 'scrollTop', MAX_SCROLL + 50);

      await expect.poll(() => thumb.getBoundingClientRect().height).toBeLessThan(restingHeight);
      expect(thumb.getBoundingClientRect().height).toBeGreaterThan(restingHeight * 0.9);
      expect(thumb.getBoundingClientRect().bottom).toBeCloseTo(
        scrollbar.getBoundingClientRect().bottom,
        0,
      );
    });

    it('restores the resting thumb size once the viewport settles back into range', async () => {
      const { viewport, thumb } = await renderScrollArea('vertical');

      const restingHeight = thumb.getBoundingClientRect().height;

      overscroll(viewport, 'scrollTop', -50);
      await expect.poll(() => thumb.getBoundingClientRect().height).toBeLessThan(restingHeight);

      overscroll(viewport, 'scrollTop', 100);
      await expect.poll(() => thumb.getBoundingClientRect().height).toBeCloseTo(restingHeight, 0);
    });

    it('shrinks and pins the horizontal thumb to the inline start while overscrolling (LTR)', async () => {
      const { viewport, scrollbar, thumb } = await renderScrollArea('horizontal');

      const restingWidth = thumb.getBoundingClientRect().width;

      overscroll(viewport, 'scrollLeft', -50);

      await expect.poll(() => thumb.getBoundingClientRect().width).toBeLessThan(restingWidth);
      expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
      expect(thumb.getBoundingClientRect().left).toBeCloseTo(
        scrollbar.getBoundingClientRect().left,
        0,
      );
    });

    it('shrinks and pins the horizontal thumb to the inline end while overscrolling (LTR)', async () => {
      const { viewport, scrollbar, thumb } = await renderScrollArea('horizontal');

      const restingWidth = thumb.getBoundingClientRect().width;

      overscroll(viewport, 'scrollLeft', MAX_SCROLL + 50);

      await expect.poll(() => thumb.getBoundingClientRect().width).toBeLessThan(restingWidth);
      expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
      expect(thumb.getBoundingClientRect().right).toBeCloseTo(
        scrollbar.getBoundingClientRect().right,
        0,
      );
    });

    it('shrinks and pins the horizontal thumb to the inline start while overscrolling (RTL)', async () => {
      const { viewport, scrollbar, thumb } = await renderScrollArea('horizontal', 'rtl');

      const restingWidth = thumb.getBoundingClientRect().width;

      overscroll(viewport, 'scrollLeft', 50);

      await expect.poll(() => thumb.getBoundingClientRect().width).toBeLessThan(restingWidth);
      expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
      expect(thumb.getBoundingClientRect().right).toBeCloseTo(
        scrollbar.getBoundingClientRect().right,
        0,
      );
    });

    it('shrinks and pins the horizontal thumb to the inline end while overscrolling (RTL)', async () => {
      const { viewport, scrollbar, thumb } = await renderScrollArea('horizontal', 'rtl');

      const restingWidth = thumb.getBoundingClientRect().width;

      overscroll(viewport, 'scrollLeft', -(MAX_SCROLL + 50));

      await expect.poll(() => thumb.getBoundingClientRect().width).toBeLessThan(restingWidth);
      expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth * 0.9);
      expect(thumb.getBoundingClientRect().left).toBeCloseTo(
        scrollbar.getBoundingClientRect().left,
        0,
      );
    });
  });
});
