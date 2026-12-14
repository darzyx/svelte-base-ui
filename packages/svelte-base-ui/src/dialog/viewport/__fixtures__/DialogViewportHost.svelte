<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario: 'mounted-by-default' | 'keep-mounted';
    open?: boolean;
  }

  let { scenario, open = true }: Props = $props();
  let uncontrolledOpen = $state(false);
</script>

{#if scenario === 'mounted-by-default'}
  <Dialog.Root bind:open={uncontrolledOpen} modal={false}>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Viewport data-testid="viewport">
        <Dialog.Popup data-testid="popup">Content</Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'keep-mounted'}
  <Dialog.Root {open} modal={false}>
    <Dialog.Portal keepMounted>
      <Dialog.Viewport data-testid="viewport">
        <Dialog.Popup>Content</Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
