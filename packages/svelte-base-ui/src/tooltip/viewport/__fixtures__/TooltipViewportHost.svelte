<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tooltip } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'far-edge' | 'instant-focus';
    children?: Snippet;
  }

  let { mode = 'wrapper', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <Tooltip.Root open>
    <Tooltip.Trigger>Trigger</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>
          {@render children?.()}
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'far-edge'}
  {@html `<style>[data-testid="positioner"] { transition: transform 100ms; }</style>`}
  <Tooltip.Root>
    <Tooltip.Trigger delay={0} closeDelay={0} style="position: fixed; top: 200px; left: 300px;">
      Trigger
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner side="left" data-testid="positioner">
        <Tooltip.Popup>
          <Tooltip.Viewport>Content</Tooltip.Viewport>
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if mode === 'instant-focus'}
  <Tooltip.Root>
    <Tooltip.Trigger delay={0} closeDelay={0}>Trigger</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>
          <Tooltip.Viewport data-testid="viewport">Content</Tooltip.Viewport>
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{/if}
