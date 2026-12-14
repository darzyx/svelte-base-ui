<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Dialog } from '../../index.js';

  interface Props {
    children?: Snippet;
    open?: boolean;
    modal?: boolean | 'trap-focus';
    withPopup?: boolean;
  }

  let { children, open = true, modal = false, withPopup = true }: Props = $props();
</script>

<Dialog.Root {open} {modal}>
  <Dialog.Portal>
    {#if withPopup}
      <Dialog.Popup>
        {@render children?.()}
      </Dialog.Popup>
    {:else}
      {@render children?.()}
    {/if}
  </Dialog.Portal>
</Dialog.Root>
