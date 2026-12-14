import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { flushSync } from 'svelte';
import FieldErrorHost from './__fixtures__/FieldErrorHost.svelte';

describe('<Field.Error /> animations (browser)', () => {
  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  it('triggers enter animation via data-starting-style when mounting', async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    let transitionFinished = false;
    const screen = await render(FieldErrorHost, {
      scenario: 'anim-enter',
      onTransitionEnd: () => {
        transitionFinished = true;
      },
    });

    expect(document.querySelector('[data-testid="error"]')).toBe(null);

    await userEvent.click(screen.getByText('Show'));

    await expect.poll(() => transitionFinished).toBe(true);
    expect(document.querySelector('[data-testid="error"]')).not.toBe(null);
  });

  it('applies data-ending-style before unmount', async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    await render(FieldErrorHost, { scenario: 'anim-exit' });

    expect(document.querySelector('[data-testid="error"]')).not.toBe(null);

    const hideBtn = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent === 'Hide',
    )!;
    flushSync(() => {
      hideBtn.click();
    });

    expect(document.querySelector('[data-testid="error"]')).toHaveAttribute('data-ending-style');

    await expect.poll(() => document.querySelector('[data-testid="error"]')).toBe(null);
  });
});
