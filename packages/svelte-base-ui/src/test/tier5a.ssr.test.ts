import { describe, expect, it } from 'vitest';
import { render as ssrRender } from 'svelte/server';
import Tier5AHost from './__fixtures__/Tier5AHost.svelte';

describe('Tier 5A SSR', () => {
  it.each(['menu', 'menubar', 'context-menu', 'navigation-menu'] as const)(
    'renders %s on the server without errors or duplicate ids',
    (mode) => {
      const { body } = ssrRender(Tier5AHost, { props: { mode } });
      expect(body.length).toBeGreaterThan(0);

      const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
    },
  );
});
