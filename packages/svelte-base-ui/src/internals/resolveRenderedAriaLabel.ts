export interface ResolveRenderedAriaLabelProps {
  'aria-label'?: string | undefined;
  render?: unknown;
}

/**
 * Resolves an element's `aria-label`. Svelte `render` snippets are opaque and are expected to
 * keep the `aria-labelledby` passed to them in sync with any `aria-label` they add directly.
 *
 * @internal
 */
export function resolveRenderedAriaLabel(
  props: ResolveRenderedAriaLabelProps,
): string | undefined {
  return props['aria-label'];
}
