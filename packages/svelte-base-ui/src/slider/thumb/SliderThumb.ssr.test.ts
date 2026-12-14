import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import SliderThumbHost from './__fixtures__/SliderThumbHost.svelte';

describe('<Slider.Thumb /> (SSR)', () => {
  it('single thumb', () => {
    const { body } = render(SliderThumbHost, {
      props: { scenario: 'ssr-single' },
    });

    expect(body).toContain('data-testid="thumb"');
    expect(body).toMatch(/inset-inline-start:\s*30%/);
  });

  it('renders the inline pre-hydration script for edge-aligned thumbs', () => {
    const { body } = render(SliderThumbHost, {
      props: { scenario: 'ssr-edge-single' },
    });

    expect(body).toContain('<script>');
  });

  it('renders a single pre-hydration script with the last thumb', () => {
    const { body } = render(SliderThumbHost, {
      props: { scenario: 'ssr-edge-multiple' },
    });

    const scripts = body.match(/<script>/g) ?? [];
    expect(scripts).toHaveLength(1);

    // The script must render inside the last thumb (data-index="1") so all preceding thumbs are in the DOM.
    const lastThumbIdx = body.indexOf('data-index="1"');
    const scriptIdx = body.indexOf('<script>');
    expect(lastThumbIdx).toBeGreaterThan(-1);
    expect(scriptIdx).toBeGreaterThan(lastThumbIdx);
  });

  it('multiple thumbs', () => {
    const { body } = render(SliderThumbHost, {
      props: { scenario: 'ssr-multiple' },
    });

    const matches = Array.from(body.matchAll(/inset-inline-start:\s*(\d+%)/g), (m) => m[1]);
    expect(matches).toEqual(['30%', '40%']);
  });
});
