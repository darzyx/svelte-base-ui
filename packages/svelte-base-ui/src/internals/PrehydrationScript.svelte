<script lang="ts">
  import { useCSPContext } from './csp-context/index.js';

  export interface PrehydrationScriptProps {
    /**
     * Inline pre-hydration script source (empty in client bundles via `#prehydration/*`).
     */
    script: string;
  }

  let { script }: PrehydrationScriptProps = $props();
  const csp = useCSPContext();

  // Render on SSR and during initial client hydration pass so hydration markers match;
  // unmount cleanly once hydrated.
  let hydrated = $state(false);
  $effect(() => {
    hydrated = true;
  });
</script>

{#if !hydrated}
  {@html `<script${csp.nonce ? ` nonce="${csp.nonce.replace(/"/g, '&quot;')}"` : ''}>${script}</script>`}
{/if}
