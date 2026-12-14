/**
 * Resolves a component ID from an explicit override or a Svelte 5 `$props.id()` fallback.
 */
export function createBaseUiId(
  idOverride: () => string | undefined,
  defaultId: string,
): () => string {
  return () => idOverride() ?? defaultId;
}

export const useBaseUiId = createBaseUiId;
