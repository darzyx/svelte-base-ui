<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario: 'disabled-native' | 'disabled-custom';
  }

  let { scenario }: Props = $props();
</script>

{#if scenario === 'disabled-native'}
  <Dialog.Root modal={false}>
    <Dialog.Trigger disabled />
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Popup>
        <Dialog.Title>title text</Dialog.Title>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'disabled-custom'}
  <Dialog.Root modal={false}>
    <Dialog.Trigger disabled nativeButton={false}>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Popup>
        <Dialog.Title>title text</Dialog.Title>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
