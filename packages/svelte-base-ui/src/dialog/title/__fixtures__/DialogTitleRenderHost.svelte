<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario: 'render-custom-id' | 'render-remove-id' | 'two-titles';
    oldRenderRemoveId?: boolean;
    withOld?: boolean;
  }

  let { scenario, oldRenderRemoveId = false, withOld = true }: Props = $props();
</script>

{#if scenario === 'render-custom-id'}
  <Dialog.Root open modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Title>
          {#snippet render(props)}
            <h2 {...props} id="custom">Title</h2>
          {/snippet}
        </Dialog.Title>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'render-remove-id'}
  <Dialog.Root open modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Title>
          {#snippet render(props)}
            <h2 {...props} id={undefined}>Title</h2>
          {/snippet}
        </Dialog.Title>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'two-titles'}
  <Dialog.Root open modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        {#if withOld}
          {#if oldRenderRemoveId}
            <Dialog.Title id="old-title">
              {#snippet render(props)}
                <h2 {...props} id={undefined}>Old</h2>
              {/snippet}
            </Dialog.Title>
          {:else}
            <Dialog.Title id="old-title">Old</Dialog.Title>
          {/if}
        {/if}
        <Dialog.Title id="new-title">New</Dialog.Title>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
