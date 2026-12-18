import type { Attachment } from 'svelte/attachments';

export interface ResolveRenderedIdProps {
  id?: string | null | undefined;
  render?: unknown;
}

/**
 * Resolves an element's id using the same precedence as Base UI's render pipeline.
 * Returns `''` when the element is given an explicitly empty id, which consumers must treat
 * as "no id" rather than falling back to the generated one, so ARIA relationships never reference
 * an id no element carries. Svelte `render` snippets are opaque and receive the resolved id in
 * their `props` argument.
 */
export function resolveRenderedId(
  props: ResolveRenderedIdProps,
  fallbackId: string | undefined,
): string | undefined {
  return props.id ?? fallbackId;
}

/**
 * Resolves an element's id and returns an attachment that publishes an explicit override id to
 * the owner while mounted. A generated fallback is never published as an override, so removing
 * an explicit id lets the element return to the generated one.
 */
export function createRenderedId(
  getProps: () => ResolveRenderedIdProps,
  getDefaultId: () => string | undefined,
  setId: ((id: string | undefined) => void) | undefined,
): { readonly id: string | undefined; readonly attachment: Attachment<HTMLElement> } {
  const id = $derived(resolveRenderedId(getProps(), getDefaultId()));
  const registeredId = $derived(id === getDefaultId() ? undefined : id);

  const attachment: Attachment<HTMLElement> = () => {
    $effect.pre(() => {
      setId?.(registeredId);
    });
    return () => {
      setId?.(undefined);
    };
  };

  return {
    get id() {
      return id;
    },
    attachment,
  };
}

export const useRenderedId = createRenderedId;
