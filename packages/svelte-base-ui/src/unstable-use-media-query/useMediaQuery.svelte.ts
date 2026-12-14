import { MediaQuery } from 'svelte/reactivity';

export interface UseMediaQueryOptions {
  /**
   * Default match value used during SSR when `matchMedia` is unavailable.
   * @default false
   */
  defaultMatches?: boolean | undefined;
  /**
   * Custom `matchMedia` implementation (useful for testing or iframes).
   */
  matchMedia?: typeof window.matchMedia | null | undefined;
  /**
   * When `true`, skips the SSR snapshot fallback and uses the client `matchMedia` result immediately.
   * @default false
   */
  noSsr?: boolean | undefined;
  /**
   * Custom server-side matcher used when `window.matchMedia` is unavailable.
   */
  ssrMatchMedia?: ((query: string) => { matches: boolean }) | null | undefined;
}

export interface UseMediaQueryReturnValue {
  readonly current: boolean;
}

/**
 * Reactive media query helper backed by Svelte 5's `MediaQuery` (with support for custom
 * `matchMedia`, `ssrMatchMedia`, and `noSsr` matching upstream Base UI).
 * Do not destructure the returned object if you want `current` to stay reactive.
 */
export function useMediaQuery(
  query: string,
  options: UseMediaQueryOptions = {},
): UseMediaQueryReturnValue {
  const normalized = query.replace(/^@media( ?)/m, '');
  const {
    defaultMatches = false,
    matchMedia: customMatchMedia,
    noSsr = false,
    ssrMatchMedia = null,
  } = options;

  const isServer = typeof window === 'undefined';
  const hasExplicitMatchMedia = 'matchMedia' in options;

  // Custom matchMedia or explicit null matchMedia path
  if (hasExplicitMatchMedia) {
    const resolvedMatchMedia = customMatchMedia ?? null;
    const initial =
      isServer && !noSsr
        ? ssrMatchMedia
          ? ssrMatchMedia(normalized).matches
          : defaultMatches
        : resolvedMatchMedia
          ? resolvedMatchMedia(normalized).matches
          : defaultMatches;

    let matches = $state(initial);

    if (!isServer && resolvedMatchMedia) {
      $effect(() => {
        const queryList = resolvedMatchMedia(normalized);
        matches = queryList.matches;
        const onChange = () => {
          matches = queryList.matches;
        };
        if (typeof queryList.addEventListener === 'function') {
          queryList.addEventListener('change', onChange);
          return () => {
            queryList.removeEventListener('change', onChange);
          };
        }
        return undefined;
      });
    }

    return {
      get current() {
        return matches;
      },
    };
  }

  const fallback =
    isServer && ssrMatchMedia !== null
      ? ssrMatchMedia(normalized).matches
      : defaultMatches;

  const mq = new MediaQuery(normalized, fallback);

  return {
    get current() {
      return mq.current;
    },
  };
}
