import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import SelectRootSsrHost from '../__fixtures__/SelectRootSsrHost.svelte';

describe('<Select.Root /> server-side rendering', () => {
  it('does not link Select.Label before hydration', () => {
    const { body } = render(SelectRootSsrHost);

    const labelMatch = body.match(/<div[^>]*data-testid="label"[^>]*>/);
    const triggerMatch = body.match(/<button[^>]*data-testid="trigger"[^>]*>/);

    expect(labelMatch).not.toBeNull();
    expect(triggerMatch).not.toBeNull();

    const labelTag = labelMatch![0];
    const triggerTag = triggerMatch![0];

    expect(labelTag).toMatch(/\bid="[^"]+"/);
    expect(triggerTag).toMatch(/\bid="[^"]+"/);
    expect(triggerTag).not.toContain('aria-labelledby');
  });
});
