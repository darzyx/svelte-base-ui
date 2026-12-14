import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Smoke from './__fixtures__/Smoke.svelte';

describe('harness (browser)', () => {
  it('mounts and computes layout in a real browser', async () => {
    const screen = await render(Smoke, { label: 'real-browser' });
    const el = screen.getByTestId('smoke').element();
    expect(el.textContent).toBe('real-browser');
    expect(el.getBoundingClientRect().height).toBeGreaterThan(0);
  });
});
