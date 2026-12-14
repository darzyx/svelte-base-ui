<script lang="ts">
  import { useCSPContext } from './csp-context/index.js';

  export interface PrehydrationScriptProps {
    /**
     * Inline pre-hydration script source. Shipped identically on server and client so Svelte's
     * dev hydration hash check (`check_hash`) never warns, then unmounted once hydrated.
     */
    script: string;
  }

  let { script }: PrehydrationScriptProps = $props();
  const csp = useCSPContext();

  // Render on SSR and during initial client hydration pass so hydration markers and
  // `{@html}` content match identically; unmount cleanly once hydrated.
  let hydrated = $state(false);
  $effect(() => {
    hydrated = true;
  });
</script>

{#if !hydrated}
  {@html `<script${csp.nonce ? ` nonce="${csp.nonce.replace(/"/g, '&quot;')}"` : ''}>${script}</script>`}
{/if}
