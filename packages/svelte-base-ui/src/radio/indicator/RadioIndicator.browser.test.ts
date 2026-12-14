import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from 'vitest-browser-svelte';
import RadioIndicatorUpstreamHost from './__fixtures__/RadioIndicatorUpstreamHost.svelte';

function injectStyle(css: string): HTMLStyleElement {
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);
  return styleEl;
}

describe('<Radio.Indicator /> (browser)', () => {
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
    const screen = await render(RadioIndicatorUpstreamHost, {
      scenario: 'remove-no-animation',
    });

    expect(document.querySelector('[data-testid="indicator-a"]')).not.toBeNull();

    await screen.getByRole('button', { name: 'Close' }).click();

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="indicator-a"]')).toBeNull();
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
    const screen = await render(RadioIndicatorUpstreamHost, {
      scenario: 'remove-on-animation-finish',
      onAnimationEnd: () => {
        animationFinished = true;
      },
    });

    expect(document.querySelector('[data-testid="indicator-a"]')).not.toBeNull();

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
      const screen = await render(RadioIndicatorUpstreamHost, {
        scenario: 'enter-starting-style',
        onTransitionEnd: () => {
          transitionFinished = true;
        },
      });

      expect(document.querySelector('[data-testid="indicator-a"]')).toBeNull();

      await screen.getByRole('button', { name: 'Select a' }).click();

      await vi.waitFor(() => {
        expect(transitionFinished).toBe(true);
      });

      expect(document.querySelector('[data-testid="indicator-a"]')).not.toBeNull();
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

      const screen = await render(RadioIndicatorUpstreamHost, {
        scenario: 'ending-style-before-unmount',
      });

      expect(document.querySelector('[data-testid="indicator-a"]')).not.toBeNull();

      (screen.getByRole('button', { name: 'Select b' }).element() as HTMLButtonElement).click();
      flushSync();

      expect(
        document.querySelector('[data-testid="indicator-a"]')?.hasAttribute('data-ending-style'),
      ).toBe(true);

      await vi.waitFor(() => {
        expect(document.querySelector('[data-testid="indicator-a"]')).toBeNull();
      });
    });
  });
});
