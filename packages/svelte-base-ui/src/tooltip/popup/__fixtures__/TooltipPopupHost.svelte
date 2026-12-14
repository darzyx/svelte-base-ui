<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tooltip } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'children' | 'outside-positioner';
    children?: Snippet;
  }

  let { mode = 'children', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <Tooltip.Root open>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        {@render children?.()}
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'children'}
  <Tooltip.Root open>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'outside-positioner'}
  <Tooltip.Root open>
    <Tooltip.Portal>
      <Tooltip.Popup />
    </Tooltip.Portal>
  </Tooltip.Root>
{/if}
