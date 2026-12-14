import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Tier4Host from './__fixtures__/Tier4Host.svelte';

describe('Tier 4 SSR (Slider, NumberField, OTPField, ScrollArea)', () => {
  it('renders all Tier 4 components cleanly on the server without DOM globals', () => {
    const { body } = render(Tier4Host, { props: { mode: 'all' } });
    expect(body).toContain('data-testid="slider-root"');
    expect(body).toContain('data-testid="nf-root"');
    expect(body).toContain('data-testid="otp-root"');
    expect(body).toContain('data-testid="sa-root"');
  });
});
