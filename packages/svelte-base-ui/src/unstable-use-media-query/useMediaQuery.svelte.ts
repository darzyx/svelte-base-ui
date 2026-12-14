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

function normalizeQuery(query: string): string {
  return query.replace(/^@media( ?)/m, '');
}

/**
 * Reactive media query helper backed by Svelte 5's `MediaQuery` (with support for reactive
 * query getters, custom `matchMedia`, `ssrMatchMedia`, and hydration-safe `noSsr` matching
 * upstream Base UI).
 * Do not destructure the returned object if you want `current` to stay reactive.
 */
export function useMediaQuery(
  query: string | (() => string),
  options: UseMediaQueryOptions = {},
): UseMediaQueryReturnValue {
  const getNormalized = () => normalizeQuery(typeof query === 'function' ? query() : query);
  const {
    defaultMatches = false,
    matchMedia: customMatchMedia,
    noSsr = false,
    ssrMatchMedia = null,
  } = options;

  const isServer = typeof window === 'undefined';
  const hasExplicitMatchMedia = 'matchMedia' in options;

  function getServerSnapshot(normalized: string): boolean {
    if (ssrMatchMedia) {
      return ssrMatchMedia(normalized).matches;
    }
    return defaultMatches;
  }

  // Custom matchMedia, explicit null matchMedia, or reactive getter query path
  if (hasExplicitMatchMedia || typeof query === 'function' || !noSsr) {
    const resolveMatchMedia = (): typeof window.matchMedia | null => {
      if (hasExplicitMatchMedia) {
        return customMatchMedia ?? null;
      }
      if (!isServer && typeof window.matchMedia === 'function') {
        return window.matchMedia.bind(window);
      }
      return null;
    };

    const initialQuery = getNormalized();
    const initialMatchMedia = resolveMatchMedia();
    const initial = !noSsr
      ? getServerSnapshot(initialQuery)
      : initialMatchMedia
        ? initialMatchMedia(initialQuery).matches
        : defaultMatches;

    let matches = $state(initial);

    if (!isServer) {
      $effect(() => {
        const normalized = getNormalized();
        const mm = resolveMatchMedia();
        if (!mm) {
          matches = getServerSnapshot(normalized);
          return undefined;
        }
        const queryList = mm(normalized);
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

  // Client-only `noSsr: true` with static string query and native `window.matchMedia`
  const mq = new MediaQuery(getNormalized(), defaultMatches);

  return {
    get current() {
      return mq.current;
    },
  };
}
