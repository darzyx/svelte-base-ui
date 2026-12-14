<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setCSPContext } from '../internals/csp-context/index.js';

  export interface CSPProviderProps {
    nonce?: string | undefined;
    disableStyleElements?: boolean | undefined;
    children?: Snippet | undefined;
  }

  let { nonce, disableStyleElements = false, children }: CSPProviderProps = $props();

  setCSPContext({
    get nonce() {
      return nonce;
    },
    get disableStyleElements() {
      return disableStyleElements;
    },
  });
</script>

{@render children?.()}
