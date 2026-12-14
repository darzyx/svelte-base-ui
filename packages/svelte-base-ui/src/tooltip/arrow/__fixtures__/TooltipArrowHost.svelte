<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tooltip } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'arrow';
    arrowPadding?: number | undefined;
    triggerWidth?: number;
    children?: Snippet;
  }

  let { mode = 'arrow', arrowPadding, triggerWidth = 20, children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <Tooltip.Root open>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>
          {@render children?.()}
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else}
  <div style="position: fixed; top: 0; left: 0;">
    <Tooltip.Root open>
      <Tooltip.Trigger style="width: {triggerWidth}px; height: 20px;">T</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="bottom" {arrowPadding}>
          <Tooltip.Popup style="width: 200px; height: 40px;">
            <Tooltip.Arrow data-testid="arrow" style="width: 10px; height: 10px;" />
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </div>
{/if}
