<script lang="ts">
  import { Dialog } from '../../index.js';

  interface Props {
    scenario: 'render-custom-id' | 'render-remove-id' | 'two-descriptions';
    oldRenderRemoveId?: boolean;
    withOld?: boolean;
  }

  let { scenario, oldRenderRemoveId = false, withOld = true }: Props = $props();
</script>

{#if scenario === 'render-custom-id'}
  <Dialog.Root open modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Description>
          {#snippet render(props)}
            <p {...props} id="custom">Description</p>
          {/snippet}
        </Dialog.Description>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'render-remove-id'}
  <Dialog.Root open modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        <Dialog.Description>
          {#snippet render(props)}
            <p {...props} id={undefined}>Description</p>
          {/snippet}
        </Dialog.Description>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if scenario === 'two-descriptions'}
  <Dialog.Root open modal={false}>
    <Dialog.Portal>
      <Dialog.Popup>
        {#if withOld}
          {#if oldRenderRemoveId}
            <Dialog.Description id="old-description">
              {#snippet render(props)}
                <p {...props} id={undefined}>Old</p>
              {/snippet}
            </Dialog.Description>
          {:else}
            <Dialog.Description id="old-description">Old</Dialog.Description>
          {/if}
        {/if}
        <Dialog.Description id="new-description">New</Dialog.Description>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{/if}
