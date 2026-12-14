<script lang="ts">
  import { AlertDialog } from '../../alert-dialog/index.js';
  import { Dialog } from '../../dialog/index.js';

  let {
    variant = 'dialog',
    mode = 'basic',
    defaultOpen = false,
    onOpenChange,
    handle,
    onReady,
  }: {
    variant?: 'dialog' | 'alert-dialog';
    mode?: 'basic' | 'actions' | 'handle';
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
    handle?: any;
    onReady?: (actions: { close: () => void; unmount: () => void }) => void;
  } = $props();

  let rootInstance: any = $state(null);

  $effect(() => {
    if (rootInstance && onReady) {
      onReady({
        close: () => rootInstance.close(),
        unmount: () => rootInstance.unmount(),
      });
    }
  });
</script>

{#if variant === 'dialog'}
  {#if mode === 'basic'}
    <Dialog.Root {defaultOpen} {onOpenChange}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {:else if mode === 'actions'}
    <Dialog.Root bind:this={rootInstance} {defaultOpen} {onOpenChange}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  {:else if mode === 'handle'}
    <div>
      <Dialog.Trigger {handle} id="trigger-1" payload={1}>Trigger 1</Dialog.Trigger>
      <Dialog.Trigger {handle} id="trigger-2" payload={2}>Trigger 2</Dialog.Trigger>
      <Dialog.Root {handle}>
        {#snippet children({ payload })}
          <Dialog.Portal>
            <Dialog.Popup data-testid="content">{payload}</Dialog.Popup>
          </Dialog.Portal>
        {/snippet}
      </Dialog.Root>
    </div>
  {/if}
{:else if mode === 'basic'}
  <AlertDialog.Root {defaultOpen} {onOpenChange}>
    <AlertDialog.Trigger>Open</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup>
        <AlertDialog.Close>Close</AlertDialog.Close>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if mode === 'actions'}
  <AlertDialog.Root bind:this={rootInstance} {defaultOpen} {onOpenChange}>
    <AlertDialog.Trigger>Open</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Popup>
        <AlertDialog.Close>Close</AlertDialog.Close>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
{:else if mode === 'handle'}
  <div>
    <AlertDialog.Trigger {handle} id="trigger-1" payload={1}>Trigger 1</AlertDialog.Trigger>
    <AlertDialog.Trigger {handle} id="trigger-2" payload={2}>Trigger 2</AlertDialog.Trigger>
    <AlertDialog.Root {handle}>
      {#snippet children({ payload })}
        <AlertDialog.Portal>
          <AlertDialog.Popup data-testid="content">{payload}</AlertDialog.Popup>
        </AlertDialog.Portal>
      {/snippet}
    </AlertDialog.Root>
  </div>
{/if}
