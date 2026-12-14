import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import MediaQueryProbe from './__fixtures__/MediaQueryProbe.svelte';

describe('useMediaQuery (SSR)', () => {
  it('uses ssrMatchMedia for the server snapshot', () => {
    const ssrMatchMedia = vi.fn(() => ({ matches: true }));

    const { body } = render(MediaQueryProbe, {
      props: {
        query: '(min-width: 600px)',
        options: { ssrMatchMedia },
      },
    });

    expect(ssrMatchMedia).toHaveBeenCalledWith('(min-width: 600px)');
    expect(body).toContain('>true<');
  });

  it('uses the client matchMedia result as the server snapshot when noSsr is set', () => {
    const matchMedia = vi.fn(() => ({ matches: true })) as unknown as typeof window.matchMedia;

    const { body: withNoSsr } = render(MediaQueryProbe, {
      props: {
        query: '(min-width: 600px)',
        options: { matchMedia, defaultMatches: false, noSsr: true },
      },
    });
    expect(withNoSsr).toContain('>true<');

    const { body: withoutNoSsr } = render(MediaQueryProbe, {
      props: {
        query: '(min-width: 600px)',
        options: { matchMedia, defaultMatches: false },
      },
    });
    expect(withoutNoSsr).toContain('>false<');
  });
});
