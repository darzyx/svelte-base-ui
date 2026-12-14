import { MediaQuery } from 'svelte/reactivity';

export interface UseMediaQueryOptions {
  /**
   * Default match value used during SSR when `matchMedia` is unavailable.
   * @default false
   */
  defaultMatches?: boolean | undefined;
  /**
   * Custom server-side matcher used when `window.matchMedia` is unavailable.
   */
  ssrMatchMedia?: ((query: string) => { matches: boolean }) | undefined;
}

export interface UseMediaQueryReturnValue {
  readonly current: boolean;
}

/**
 * Reactive media query helper backed by Svelte 5's `MediaQuery`.
 * Do not destructure the returned object if you want `current` to stay reactive.
 */
export function useMediaQuery(
  query: string,
  options: UseMediaQueryOptions = {},
): UseMediaQueryReturnValue {
  const normalized = query.replace(/^@media( ?)/m, '');
  const { defaultMatches = false, ssrMatchMedia = null } = options;

  const fallback =
    typeof window === 'undefined' && ssrMatchMedia !== null
      ? ssrMatchMedia(normalized).matches
      : defaultMatches;

  const mq = new MediaQuery(normalized, fallback);

  return {
    get current() {
      return mq.current;
    },
  };
}
