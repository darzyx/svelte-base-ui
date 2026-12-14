import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import CheckboxIndicatorUpstreamHost from './__fixtures__/CheckboxIndicatorUpstreamHost.svelte';

function injectStyle(css: string): HTMLStyleElement {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return styleEl;
}

describe('<Checkbox.Indicator /> (browser)', () => {
  let styleEl: HTMLStyleElement | null = null;

  beforeEach(() => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    styleEl?.remove();
    styleEl = null;
    delete (globalThis as any).BASE_UI_ANIMATIONS_DISABLED;
  });

  it('should remove the indicator when there is no exit animation defined', async () => {
    const screen = await render(CheckboxIndicatorUpstreamHost, {
      scenario: 'remove-no-animation',
    });

    expect(document.querySelector('[data-testid="indicator"]')).not.toBeNull();

    await screen.getByRole('button', { name: 'Close' }).click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="indicator"]')).toBeNull();
    });
  });

  it('should remove the indicator when the animation finishes', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    styleEl = injectStyle(`
      @keyframes test-anim {
        to { opacity: 0; }
      }
      .animation-test-indicator[data-ending-style] {
        animation: test-anim 1ms;
      }
    `);

    let animationFinished = false;
    const screen = await render(CheckboxIndicatorUpstreamHost, {
      scenario: 'remove-on-animation-finish',
      onAnimationEnd: () => {
        animationFinished = true;
      },
    });

    expect(document.querySelector('[data-testid="indicator"]')).not.toBeNull();

    await screen.getByRole('button', { name: 'Close' }).click();

    await vi.waitFor(() => {
      expect(animationFinished).toBe(true);
    });
  });

  describe('animations', () => {
    it('triggers enter animation via data-starting-style when mounting', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        .animation-test-indicator {
          transition: opacity 1ms;
        }
        .animation-test-indicator[data-starting-style],
        .animation-test-indicator[data-ending-style] {
          opacity: 0;
        }
      `);

      let transitionFinished = false;
      const getAnimations = vi.fn((): Animation[] => []);

      const screen = await render(CheckboxIndicatorUpstreamHost, {
        scenario: 'enter-starting-style',
        onTransitionEnd: () => {
          transitionFinished = true;
        },
        onIndicatorRef: (element: HTMLSpanElement | null) => {
          if (element) {
            element.getAnimations = getAnimations;
          }
        },
      });

      expect(document.querySelector('[data-testid="indicator"]')).toBeNull();

      await screen.getByRole('button', { name: 'Check' }).click();

      await vi.waitFor(() => {
        expect(transitionFinished).toBe(true);
      });

      expect(document.querySelector('[data-testid="indicator"]')).not.toBeNull();
      expect(getAnimations).not.toHaveBeenCalled();
    });

    it('applies data-ending-style before unmount', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        @keyframes test-anim {
          to { opacity: 0; }
        }
        .animation-test-indicator[data-ending-style] {
          animation: test-anim 20ms;
        }
      `);

      const screen = await render(CheckboxIndicatorUpstreamHost, {
        scenario: 'ending-style-before-unmount',
      });

      expect(document.querySelector('[data-testid="indicator"]')).not.toBeNull();

      (screen.getByRole('button', { name: 'Uncheck' }).element() as HTMLButtonElement).click();
      flushSync();

      expect(
        document.querySelector('[data-testid="indicator"]')?.hasAttribute('data-ending-style'),
      ).toBe(true);

      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="indicator"]')).toBeNull();
      });
    });

    it('removes all indicators in a single commit when multiple checkboxes are unchecked', async () => {
      (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
      styleEl = injectStyle(`
        @keyframes test-anim {
          to { opacity: 0; }
        }
        .animation-test-indicator[data-ending-style] {
          animation: test-anim 1ms;
        }
      `);

      const screen = await render(CheckboxIndicatorUpstreamHost, {
        scenario: 'batch-remove-multiple',
      });

      const indicatorCounts: number[] = [];
      const observer = new MutationObserver(() => {
        indicatorCounts.push(document.querySelectorAll('[data-testid^="indicator-"]').length);
      });
      observer.observe(document.body, { childList: true, subtree: true });

      try {
        await screen.getByRole('button', { name: 'Uncheck' }).click();

        await vi.waitFor(() => {
          expect(document.querySelector('[data-testid="indicator-0"]')).toBeNull();
        });
        expect(document.querySelector('[data-testid="indicator-9"]')).toBeNull();

        expect(indicatorCounts).toContain(0);
        expect(indicatorCounts.every((count) => count === 0 || count === 10)).toBe(true);
      } finally {
        observer.disconnect();
      }
    });
  });
});
