import type { Snippet } from 'svelte';

export interface CSPProviderProps {
  nonce?: string | undefined;
  disableStyleElements?: boolean | undefined;
  children?: Snippet | undefined;
}
