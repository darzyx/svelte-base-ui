/**
 * The server can't know the visitor's locale, so format with a fixed `'en-US'` locale during SSR
 * and initial hydration, then switch to the visitor's runtime locale once hydrated.
 */
export function createFormatLocale(
  getLocale: () => Intl.LocalesArgument | undefined,
): { readonly current: Intl.LocalesArgument | undefined } {
  let hydrated = $state(false);

  $effect(() => {
    hydrated = true;
  });

  const current = $derived(getLocale() ?? (hydrated ? undefined : 'en-US'));

  return {
    get current() {
      return current;
    },
  };
}
