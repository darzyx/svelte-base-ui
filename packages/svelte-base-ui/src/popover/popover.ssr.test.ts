import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import PopoverTestHost from './__fixtures__/PopoverTestHost.svelte';

describe('<Popover /> SSR', () => {
  it('renders trigger on the server and renders nothing for portals (matching upstream)', () => {
    const result = render(PopoverTestHost, {
      props: { defaultOpen: true, keepMounted: true },
    });

    expect(result.body).toContain('Open Popover');
    expect(result.body).toContain('aria-expanded="true"');
    expect(result.body).not.toContain('data-base-ui-portal');
    expect(result.body).not.toContain('Popover Title');
  });
});
