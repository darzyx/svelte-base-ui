<script lang="ts">
  import { Popover } from '../../index.js';

  interface Props {
    scenario:
      | 'custom-id'
      | 'undefined-id'
      | 'render-custom-id'
      | 'render-undefined-id'
      | 'two-descriptions';
    oldRenderWithoutId?: boolean;
    withOld?: boolean;
  }

  let { scenario, oldRenderWithoutId = false, withOld = true }: Props = $props();
</script>

<Popover.Root open>
  <Popover.Trigger>Trigger</Popover.Trigger>
  <Popover.Portal>
    <Popover.Positioner>
      <Popover.Popup>
        {#if scenario === 'custom-id'}
          <Popover.Description id="custom-description">Description</Popover.Description>
        {:else if scenario === 'undefined-id'}
          <Popover.Description id={undefined}>Description</Popover.Description>
        {:else if scenario === 'render-custom-id'}
          <Popover.Description>
            {#snippet render(props)}
              <p {...props} id="custom">Description</p>
            {/snippet}
          </Popover.Description>
        {:else if scenario === 'render-undefined-id'}
          <Popover.Description>
            {#snippet render(props)}
              <p {...props} id={undefined}>Description</p>
            {/snippet}
          </Popover.Description>
        {:else if scenario === 'two-descriptions'}
          {#if withOld}
            {#if oldRenderWithoutId}
              <Popover.Description id="old-description">
                {#snippet render(props)}
                  <p {...props} id={undefined}>Old</p>
                {/snippet}
              </Popover.Description>
            {:else}
              <Popover.Description id="old-description">Old</Popover.Description>
            {/if}
          {/if}
          <Popover.Description id="new-description">New</Popover.Description>
        {/if}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
