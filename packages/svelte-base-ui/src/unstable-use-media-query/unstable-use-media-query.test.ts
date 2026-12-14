import { render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import MediaQueryProbe from './__fixtures__/MediaQueryProbe.svelte';

function createMatchMedia(initialMatches: boolean) {
  const listeners = new Set<() => void>();
  const mediaQueryList = {
    matches: initialMatches,
    addEventListener: vi.fn((_type: string, listener: () => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: string, listener: () => void) => {
      listeners.delete(listener);
    }),
  };
  const matchMedia = vi.fn(() => mediaQueryList) as unknown as typeof window.matchMedia;

  return {
    matchMedia,
    listeners,
    setMatches(matches: boolean) {
      mediaQueryList.matches = matches;
      flushSync(() => {
        listeners.forEach((listener) => listener());
      });
    },
  };
}

describe('useMediaQuery', () => {
  it('returns defaultMatches when matchMedia is unavailable', () => {
    render(MediaQueryProbe, { query: '(min-width: 600px)', options: { matchMedia: null } });
    expect(screen.getByTestId('result')).toHaveTextContent('false');

    render(MediaQueryProbe, {
      query: '(min-width: 600px)',
      options: { matchMedia: null, defaultMatches: true },
    });
    expect(screen.getAllByTestId('result')[1]).toHaveTextContent('true');
  });

  it('subscribes to the provided matchMedia and updates on change', () => {
    const media = createMatchMedia(false);

    const { unmount } = render(MediaQueryProbe, {
      query: '@media (min-width: 600px)',
      options: { matchMedia: media.matchMedia },
    });

    expect(media.matchMedia).toHaveBeenCalledWith('(min-width: 600px)');
    expect(screen.getByTestId('result')).toHaveTextContent('false');

    media.setMatches(true);
    expect(screen.getByTestId('result')).toHaveTextContent('true');

    unmount();
    expect(media.listeners.size).toBe(0);
  });

  it('reactively re-subscribes when a getter query changes', async () => {
    const media = createMatchMedia(false);
    const { rerender } = render(MediaQueryProbe, {
      query: '(min-width: 600px)',
      options: { matchMedia: media.matchMedia },
    });

    expect(media.matchMedia).toHaveBeenCalledWith('(min-width: 600px)');

    await rerender({
      query: '(min-width: 900px)',
      options: { matchMedia: media.matchMedia },
    });

    expect(media.matchMedia).toHaveBeenCalledWith('(min-width: 900px)');
  });
});
