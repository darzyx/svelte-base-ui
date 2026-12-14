import { describe, expect, it } from 'vitest';
import { render as ssrRender } from 'svelte/server';
import Tier5BHost from './__fixtures__/Tier5BHost.svelte';

describe('Tier 5B SSR', () => {
  it.each([
    'select-single',
    'select-multiple',
    'combobox-single',
    'combobox-multiple',
    'autocomplete',
  ] as const)('renders %s on the server without errors or duplicate ids', (mode) => {
    const { body } = ssrRender(Tier5BHost, { props: { mode } });
    expect(body.length).toBeGreaterThan(0);

    const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
