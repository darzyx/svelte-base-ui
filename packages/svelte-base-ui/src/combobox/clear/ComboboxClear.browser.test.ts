import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ClearHost from './__fixtures__/ClearHost.svelte';

describe('<Combobox.Clear /> (browser)', () => {
  let styleEl: HTMLStyleElement | null = null;

  afterEach(() => {
    styleEl?.remove();
    styleEl = null;
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = true;
  });

  function injectClearStyle() {
    styleEl = document.createElement('style');
    styleEl.textContent = `
      .animation-test-indicator {
        transition: opacity 20ms;
      }
      .animation-test-indicator[data-starting-style],
      .animation-test-indicator[data-ending-style] {
        opacity: 0;
      }
    `;
    document.head.appendChild(styleEl);
  }

  it('triggers enter animation via data-starting-style when becoming visible', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    injectClearStyle();

    let animationFinished = false;
    await render(ClearHost, {
      mode: 'animate-enter',
      onTransitionEnd: () => {
        animationFinished = true;
      },
    });

    expect(document.querySelector('[data-testid="clear"]')).toBe(null);

    const input = document.querySelector('[data-testid="input"]') as HTMLInputElement;
    await userEvent.click(input);
    await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));

    const option = document.querySelector('[role="option"]') as HTMLElement;
    await userEvent.click(option);

    await vi.waitFor(() => {
      expect(animationFinished).toBe(true);
    });
    expect(document.querySelector('[data-testid="clear"]')).not.toBe(null);
  });

  it('triggers exit animation via data-ending-style before unmount', async () => {
    (globalThis as any).BASE_UI_ANIMATIONS_DISABLED = false;
    injectClearStyle();

    let animationFinished = false;
    await render(ClearHost, {
      mode: 'animate-exit',
      onTransitionEnd: () => {
        animationFinished = true;
      },
    });

    const clear = document.querySelector('[data-testid="clear"]') as HTMLElement;
    expect(clear).not.toBe(null);

    await userEvent.click(clear);

    await vi.waitFor(() => {
      expect(animationFinished).toBe(true);
    });
  });
});
