<script lang="ts">
  import { Dialog, type DialogRootChangeEventDetails } from '../../index.js';

  interface Props {
    scenario: 'async-prevent-unmount' | 'reopen-during-exit' | 'disconnected-close-trigger';
    onOpenChange?: (open: boolean, details: DialogRootChangeEventDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
    synchronous?: boolean;
    closeGate?: Promise<void>;
    controlledOpen?: boolean;
    showTrigger?: boolean;
  }

  let {
    scenario,
    onOpenChange,
    onOpenChangeComplete,
    synchronous = false,
    closeGate,
    controlledOpen = $bindable(true),
    showTrigger = true,
  }: Props = $props();

  let busy = false;
  let dialogRef = $state<{ close: () => void; unmount: () => void } | undefined>(undefined);

  export function close() {
    dialogRef?.close();
  }

  export function unmountDialog() {
    dialogRef?.unmount();
  }

  async function handleAsyncOpenChange(nextOpen: boolean, details: DialogRootChangeEventDetails) {
    onOpenChange?.(nextOpen, details);
    if (nextOpen) {
      controlledOpen = true;
      return;
    }
    if (busy) {
      return;
    }
    busy = true;
    if (synchronous) {
      details.preventUnmountOnClose();
    }
    await (closeGate ?? Promise.resolve());
    if (!synchronous) {
      details.preventUnmountOnClose();
    }
    controlledOpen = false;
  }
</script>

{#if scenario === 'async-prevent-unmount'}
  <Dialog.Root
    bind:this={dialogRef}
    bind:open={() => controlledOpen, () => {}}
    onOpenChange={handleAsyncOpenChange}
    {onOpenChangeComplete}
  >
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup">Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'reopen-during-exit'}
  <Dialog.Root
    bind:this={dialogRef}
    bind:open={() => controlledOpen, () => {}}
    {onOpenChange}
    {onOpenChangeComplete}
  >
    <Dialog.Trigger id="trigger-a">Trigger A</Dialog.Trigger>
    <Dialog.Trigger id="trigger-b">Trigger B</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup">Content</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'disconnected-close-trigger'}
  <Dialog.Root bind:this={dialogRef} {onOpenChange}>
    {#if showTrigger}
      <Dialog.Trigger id="removable-trigger">Open</Dialog.Trigger>
    {/if}
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup">
        <Dialog.Close>Close</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
