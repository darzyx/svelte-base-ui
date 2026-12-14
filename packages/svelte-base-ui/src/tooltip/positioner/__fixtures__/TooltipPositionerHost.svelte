<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tooltip } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'outside-root' | 'outside-portal';
    children?: Snippet;
  }

  let { mode = 'wrapper', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <Tooltip.Root open>
    <Tooltip.Portal>
      {@render children?.()}
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'outside-root'}
  <Tooltip.Positioner />
{:else if mode === 'outside-portal'}
  <Tooltip.Root open>
    <Tooltip.Positioner />
  </Tooltip.Root>
{/if}
