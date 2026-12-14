<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario:
      | 'disabled-native'
      | 'disabled-custom'
      | 'undefined-onclick'
      | 'prevent-handler'
      | 'closed-keep-mounted';
    onOpenChange?: ((open: boolean, details: any) => void) | undefined;
    onclick?: ((event: any) => void) | undefined;
  }

  let { scenario, onOpenChange, onclick }: Props = $props();
</script>

{#if scenario === 'disabled-native'}
  <Dialog.Root {onOpenChange}>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Close disabled>Close</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'disabled-custom'}
  <Dialog.Root {onOpenChange}>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Close disabled nativeButton={false}>
          {#snippet render(props)}
            <span {...props}>Close</span>
          {/snippet}
        </Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'undefined-onclick'}
  <Dialog.Root {onOpenChange}>
    <Dialog.Trigger>Open</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Close onclick={undefined}>Close</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'prevent-handler'}
  <Dialog.Root defaultOpen modal={false} {onOpenChange}>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Close onclick={(event) => event.preventBaseUIHandler()}>Close</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'closed-keep-mounted'}
  <Dialog.Root open={false} modal={false} {onOpenChange}>
    <Dialog.Portal keepMounted>
      <Dialog.Popup>
        <Dialog.Close {onclick}>Close</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
