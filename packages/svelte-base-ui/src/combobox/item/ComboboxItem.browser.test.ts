import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import ItemHost from './__fixtures__/ItemHost.svelte';

describe('<Combobox.Item /> (browser)', () => {
  it('keeps the input focused after selecting an item with touch', async () => {
    await render(ItemHost, { defaultOpen: true });

    const input = document.querySelector('[data-testid="input"]') as HTMLInputElement;
    await userEvent.click(input);
    expect(document.activeElement).toBe(input);

    const options = Array.from(document.querySelectorAll('[role="option"]'));
    const two = options.find((el) => el.textContent?.trim() === 'two') as HTMLElement;
    expect(two).toBeTruthy();

    two.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        pointerType: 'touch',
        isPrimary: true,
        button: 0,
      }),
    );
    two.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }),
    );
    two.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerType: 'touch',
        isPrimary: true,
        button: 0,
      }),
    );
    two.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, button: 0 }));
    two.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));

    await vi.waitFor(() => expect(input.value).toBe('two'));
    expect(document.activeElement).toBe(input);
  });
});
