<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tooltip } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'closed';
    keepMounted?: boolean | undefined;
    children?: Snippet;
  }

  let { mode = 'closed', keepMounted, children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <Tooltip.Root open>
    {@render children?.()}
  </Tooltip.Root>
{:else}
  <Tooltip.Root>
    <Tooltip.Trigger>Trigger</Tooltip.Trigger>
    <Tooltip.Portal {keepMounted}>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{/if}
