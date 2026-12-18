import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PasswordFieldToggleIndicatorHost from '../__fixtures__/PasswordFieldToggleIndicatorHost.svelte';

describe('<PasswordField.ToggleIndicator /> animations (browser)', () => {
  afterEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = undefined;
  });

  it('applies data-starting-style when mounting', async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const screen = await render(PasswordFieldToggleIndicatorHost, {
      scenario: 'browser-starting-style',
    });

    expect(document.querySelector('[data-testid="indicator"]')).toBe(null);

    const button = screen.getByRole('button').element() as HTMLButtonElement;
    button.click();
    flushSync();

    const indicator = document.querySelector('[data-testid="indicator"]')!;
    expect(indicator).not.toBe(null);
    expect(indicator.hasAttribute('data-starting-style')).toBe(true);

    await vi.waitFor(() => {
      expect(indicator.hasAttribute('data-starting-style')).toBe(false);
    });
  });

  it('applies data-ending-style before unmount', async () => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

    const screen = await render(PasswordFieldToggleIndicatorHost, {
      scenario: 'browser-ending-style',
    });

    const indicator = document.querySelector('[data-testid="indicator"]')!;
    expect(indicator.hasAttribute('data-ending-style')).toBe(false);

    const button = screen.getByRole('button').element() as HTMLButtonElement;
    button.click();
    flushSync();

    expect(indicator.hasAttribute('data-ending-style')).toBe(true);

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="indicator"]')).toBe(null);
    });
  });
});
