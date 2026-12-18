<script lang="ts">
  import { Popover } from '../../index.js';

  interface Props {
    scenario:
      | 'custom-id'
      | 'undefined-id'
      | 'render-custom-id'
      | 'render-undefined-id'
      | 'two-titles';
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
          <Popover.Title id="custom-title">Title</Popover.Title>
        {:else if scenario === 'undefined-id'}
          <Popover.Title id={undefined}>Title</Popover.Title>
        {:else if scenario === 'render-custom-id'}
          <Popover.Title>
            {#snippet render(props)}
              <h2 {...props} id="custom">Title</h2>
            {/snippet}
          </Popover.Title>
        {:else if scenario === 'render-undefined-id'}
          <Popover.Title>
            {#snippet render(props)}
              <h2 {...props} id={undefined}>Title</h2>
            {/snippet}
          </Popover.Title>
        {:else if scenario === 'two-titles'}
          {#if withOld}
            {#if oldRenderWithoutId}
              <Popover.Title id="old-title">
                {#snippet render(props)}
                  <h2 {...props} id={undefined}>Old</h2>
                {/snippet}
              </Popover.Title>
            {:else}
              <Popover.Title id="old-title">Old</Popover.Title>
            {/if}
          {/if}
          <Popover.Title id="new-title">New</Popover.Title>
        {/if}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>
