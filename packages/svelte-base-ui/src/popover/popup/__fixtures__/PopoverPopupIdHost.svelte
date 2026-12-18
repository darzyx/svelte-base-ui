<script lang="ts">
  import { Popover } from '../../index.js';

  interface Props {
    id?: string | undefined;
    explicitUndefined?: boolean;
  }

  let { id, explicitUndefined = false }: Props = $props();
</script>

<Popover.Root open>
  <Popover.Trigger>Trigger</Popover.Trigger>
  <Popover.Portal>
    <Popover.Positioner>
      {#if explicitUndefined}
        <Popover.Popup id={undefined}>Content</Popover.Popup>
      {:else}
        <Popover.Popup {id}>Content</Popover.Popup>
      {/if}
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
