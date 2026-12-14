import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Smoke from './__fixtures__/Smoke.svelte';

describe('harness (ssr)', () => {
  it('renders a Svelte 5 component cleanly on the server', () => {
    const result = render(Smoke, { props: { label: 'server-rendered' } });
    expect(result.body).toContain('server-rendered');
    expect(result.body).toContain('data-testid="smoke"');
  });
});
