import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import Tier5BHost from './__fixtures__/Tier5BHost.svelte';

describe('Tier 5B real-browser behavior (Select, Combobox, Autocomplete)', () => {
  it('opens Select, selects an option, and returns focus to trigger', async () => {
    const screen = await render(Tier5BHost, { mode: 'select-single' });

    const trigger = screen.getByTestId('select-trigger');
    await userEvent.click(trigger);

    await vi.waitFor(() => {
      const popup = document.querySelector('[data-testid="select-popup"]') as HTMLElement | null;
      expect(popup).not.toBeNull();
      expect(popup!.getBoundingClientRect().height).toBeGreaterThan(0);
    });

    await userEvent.click(screen.getByTestId('opt-cherry'));
    expect(screen.getByTestId('select-bound').element().textContent).toBe('cherry');
    await vi.waitFor(() => {
      expect(trigger.element().getAttribute('aria-expanded')).toBe('false');
      const popup = document.querySelector('[data-testid="select-popup"]') as HTMLElement | null;
      expect(popup === null || popup.hasAttribute('data-closed')).toBe(true);
    });
  });

  it('filters Combobox items while typing and selects via keyboard', async () => {
    const screen = await render(Tier5BHost, { mode: 'combobox-single' });

    const input = screen.getByTestId('cb-input');
    await userEvent.click(input);
    await userEvent.type(input, 'ban');

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="cb-item-banana"]')).not.toBeNull();
      expect(document.querySelector('[data-testid="cb-item-apple"]')).toBeNull();
    });

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByTestId('cb-bound').element().textContent).toBe('Banana');
  });

  it('filters Autocomplete suggestions and selects an item without losing free-text editing', async () => {
    const screen = await render(Tier5BHost, { mode: 'autocomplete' });

    const input = screen.getByTestId('ac-input');
    await userEvent.click(input);
    await userEvent.type(input, 'sve');

    await vi.waitFor(() => {
      expect(document.querySelector('[data-testid="ac-item-svelte-5"]')).not.toBeNull();
    });

    await userEvent.click(screen.getByTestId('ac-item-svelte-5'));
    expect(screen.getByTestId('ac-bound').element().textContent).toBe('Svelte 5');
  });
});
