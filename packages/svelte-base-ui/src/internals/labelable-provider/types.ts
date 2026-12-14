import type { Snippet } from 'svelte';

export interface LabelableProviderProps {
  initialControlId?: string | null | undefined;
  children?: Snippet | undefined;
}
