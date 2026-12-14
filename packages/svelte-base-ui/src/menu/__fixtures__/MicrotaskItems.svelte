<script lang="ts">
  import { flushSync } from 'svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children?: Snippet } = $props();
  let ready = $state(false);

  $effect.pre(() => {
    queueMicrotask(() => {
      flushSync(() => {
        ready = true;
      });
    });
  });
</script>

{#if ready}
  {@render children?.()}
{/if}
