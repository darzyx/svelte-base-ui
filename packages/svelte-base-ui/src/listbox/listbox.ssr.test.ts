import { describe, expect, it } from 'vitest';
import { render as ssrRender } from 'svelte/server';
import ListboxSsrHost from './__fixtures__/ListboxSsrHost.svelte';

describe('Listbox SSR', () => {
  it.each(['single', 'multiple', 'disabled', 'horizontal'] as const)(
    'renders %s on the server without errors or duplicate ids',
    (mode) => {
      const { body } = ssrRender(ListboxSsrHost, { props: { mode } });
      expect(body.length).toBeGreaterThan(0);
      expect(body).toContain('role="listbox"');
      expect(body).toContain('role="option"');

      const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
    },
  );
});
