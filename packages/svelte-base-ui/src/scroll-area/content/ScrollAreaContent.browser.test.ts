import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { platform } from '../../utils/platform/index.js';
import ScrollAreaContentHost from './__fixtures__/ScrollAreaContentHost.svelte';

const OVERFLOW_Y_START = '--scroll-area-overflow-y-start';

describe('<ScrollArea.Content /> (browser)', () => {
  it('recomputes overflow when observed content resizes', async () => {
    const { getByTestId, rerender } = await render(ScrollAreaContentHost, {
      mode: 'resize',
      contentHeight: 50,
    });
    const root = getByTestId('root');

    await expect.element(root).not.toHaveAttribute('data-has-overflow-y');

    await rerender({ mode: 'resize', contentHeight: 1000 });

    await expect.element(root).toHaveAttribute('data-has-overflow-y');
  });

  // The reset sits behind a WebKit-only `@supports` query, so its effect is only
  // observable in a real WebKit browser.
  describe.skipIf(!platform.engine.webkit)('overflow CSS variables in WebKit', () => {
    async function scrollTo(viewport: HTMLElement, scrollTop: number) {
      viewport.scrollTop = scrollTop;
      viewport.dispatchEvent(new Event('scroll'));

      await expect
        .poll(() => viewport.style.getPropertyValue(OVERFLOW_Y_START))
        .toBe(`${scrollTop}px`);
    }

    function getOverflowYStart(element: HTMLElement) {
      return getComputedStyle(element).getPropertyValue(OVERFLOW_Y_START);
    }

    it('keeps the viewport overflow CSS variables out of the content subtree', async () => {
      const screen = await render(ScrollAreaContentHost, { mode: 'webkit-reset' });
      const viewport = screen.getByTestId('viewport').element() as HTMLElement;
      await scrollTo(viewport, 50);

      expect(getOverflowYStart(screen.getByTestId('sibling').element() as HTMLElement)).toBe(
        '50px',
      );
      expect(getOverflowYStart(screen.getByTestId('descendant').element() as HTMLElement)).toBe('');
    });

    it('lets a stylesheet opt the content back in', async () => {
      const screen = await render(ScrollAreaContentHost, {
        mode: 'webkit-reset',
        injectOptInStyle: true,
        contentClass: 'opt-in',
      });
      const viewport = screen.getByTestId('viewport').element() as HTMLElement;
      await scrollTo(viewport, 50);

      expect(getOverflowYStart(screen.getByTestId('descendant').element() as HTMLElement)).toBe(
        '50px',
      );
    });

    it('follows an inline opt-in as it is added and removed', async () => {
      const screen = await render(ScrollAreaContentHost, { mode: 'webkit-reset' });
      const viewport = screen.getByTestId('viewport').element() as HTMLElement;
      await scrollTo(viewport, 50);

      expect(getOverflowYStart(screen.getByTestId('descendant').element() as HTMLElement)).toBe('');

      await screen.rerender({
        mode: 'webkit-reset',
        contentStyle: { [OVERFLOW_Y_START]: 'inherit' },
      });

      expect(getOverflowYStart(screen.getByTestId('descendant').element() as HTMLElement)).toBe(
        '50px',
      );

      await screen.rerender({ mode: 'webkit-reset', contentStyle: undefined });
      await scrollTo(viewport, 75);

      expect(getOverflowYStart(screen.getByTestId('sibling').element() as HTMLElement)).toBe(
        '75px',
      );
      expect(getOverflowYStart(screen.getByTestId('descendant').element() as HTMLElement)).toBe('');
    });

    it('keeps the reset when the rendered element changes', async () => {
      const screen = await render(ScrollAreaContentHost, { mode: 'webkit-reset' });
      const viewport = screen.getByTestId('viewport').element() as HTMLElement;
      await scrollTo(viewport, 50);

      expect(getOverflowYStart(screen.getByTestId('descendant').element() as HTMLElement)).toBe('');

      await screen.rerender({ mode: 'webkit-reset', renderAsSection: true });
      await scrollTo(viewport, 75);

      const descendant = screen.getByTestId('descendant').element() as HTMLElement;
      expect(descendant.parentElement?.tagName).toBe('SECTION');
      expect(getOverflowYStart(screen.getByTestId('sibling').element() as HTMLElement)).toBe(
        '75px',
      );
      expect(getOverflowYStart(descendant)).toBe('');
    });
  });
});
