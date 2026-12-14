<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewCard } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'outside';
    children?: Snippet;
  }

  let { mode = 'wrapper', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <PreviewCard.Root open>
    {@render children?.()}
  </PreviewCard.Root>
{:else}
  <PreviewCard.Trigger />
{/if}
