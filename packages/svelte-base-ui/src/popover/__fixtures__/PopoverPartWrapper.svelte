<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Popover } from '../index.js';

  let {
    level = 'popup',
    open = true,
    children,
  }: {
    level?: 'root' | 'portal' | 'positioner' | 'popup';
    open?: boolean;
    children?: Snippet;
  } = $props();
</script>

{#if level === 'root'}
  <Popover.Root {open}>
    {@render children?.()}
  </Popover.Root>
{:else if level === 'portal'}
  <Popover.Root {open}>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      {@render children?.()}
    </Popover.Portal>
  </Popover.Root>
{:else if level === 'positioner'}
  <Popover.Root {open}>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        {@render children?.()}
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{:else}
  <Popover.Root {open}>
    <Popover.Trigger>Trigger</Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner>
        <Popover.Popup>
          {@render children?.()}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
{/if}
