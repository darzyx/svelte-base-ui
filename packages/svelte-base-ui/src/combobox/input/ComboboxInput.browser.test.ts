import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import InputHost from './__fixtures__/InputHost.svelte';

describe('<Combobox.Input /> (browser)', () => {
  it('scrolls to the start and end when pressing Home/End on overflowing input', async () => {
    await render(InputHost, { mode: 'overflow-input' });

    const input = document.querySelector('[role="combobox"]') as HTMLInputElement;
    input.focus();

    await userEvent.type(input, 'this is a very long combobox value');

    expect(input.scrollWidth).toBeGreaterThan(input.clientWidth);
    const expectedScroll = input.scrollWidth - input.clientWidth;
    expect(expectedScroll).toBeGreaterThan(0);

    input.scrollLeft = expectedScroll;
    input.setSelectionRange(input.value.length, input.value.length);

    await userEvent.keyboard('{Home}');
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(0);
    expect(input.scrollLeft).toBe(0);

    await userEvent.keyboard('{End}');
    expect(input.selectionStart).toBe(input.value.length);
    expect(input.selectionEnd).toBe(input.value.length);
    expect(Math.abs(input.scrollLeft - expectedScroll)).toBeLessThanOrEqual(2);
  });

  it('sets data-popup-side to the current popup side', async () => {
    await render(InputHost, { items: ['apple'], side: 'right' });

    const input = document.querySelector('[role="combobox"]') as HTMLInputElement;
    expect(input.hasAttribute('data-popup-side')).toBe(false);

    await userEvent.click(input);
    await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBe(null));
    expect(input.getAttribute('data-popup-side')).toBe('right');

    await userEvent.click(document.body);
    await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).toBe(null));
    expect(input.hasAttribute('data-popup-side')).toBe(false);
  });
});
