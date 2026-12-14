import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import SwitchTestHost from './__fixtures__/SwitchTestHost.svelte';

describe('<Switch /> SSR', () => {
  it('renders cleanly on the server with stable ARIA attributes and hidden input', () => {
    const result = render(SwitchTestHost, {
      props: {
        defaultChecked: true,
        name: 'alerts',
        withThumb: true,
      },
    });

    expect(result.body).toContain('role="switch"');
    expect(result.body).toContain('aria-checked="true"');
    expect(result.body).toContain('data-checked');
    expect(result.body).toContain('type="checkbox"');
    expect(result.body).toContain('name="alerts"');
  });
});
