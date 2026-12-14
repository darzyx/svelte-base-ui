import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import SliderRootHost from './__fixtures__/SliderRootHost.svelte';

describe('<Slider.Root /> (SSR)', () => {
  it('does not link Slider.Label before hydration', () => {
    const { body } = render(SliderRootHost, {
      props: { scenario: 'ssr-label' },
    });

    const rootMatch = body.match(/<div[^>]*data-testid="root"[^>]*>/);
    const labelMatch = body.match(/<div[^>]*data-testid="label"[^>]*>/);
    const inputMatch = body.match(/<input[^>]*type="range"[^>]*>/);

    expect(rootMatch).not.toBeNull();
    expect(labelMatch).not.toBeNull();
    expect(inputMatch).not.toBeNull();

    expect(rootMatch![0]).toMatch(/\bid="[^"]+"/);
    expect(labelMatch![0]).toMatch(/\bid="[^"]+"/);
    expect(rootMatch![0]).not.toContain('aria-labelledby');
    expect(inputMatch![0]).not.toContain('aria-labelledby');
  });
});
