<script lang="ts">
  import { Meter } from '../../index.js';

  interface Props {
    scenario?: 'dynamic' | 'render-custom-id' | 'render-remove-id';
  }

  let { scenario = 'dynamic' }: Props = $props();

  let labelId = $state('label-a');
  let showLabel = $state(true);
</script>

{#if scenario === 'render-custom-id'}
  <Meter.Root value={30}>
    <Meter.Label>
      {#snippet render(props)}
        <span {...props} id="custom">Battery</span>
      {/snippet}
    </Meter.Label>
  </Meter.Root>
{:else if scenario === 'render-remove-id'}
  <Meter.Root value={30}>
    <Meter.Label>
      {#snippet render(props)}
        <span {...props} id={undefined}>Battery</span>
      {/snippet}
    </Meter.Label>
  </Meter.Root>
{:else}
  <Meter.Root value={50}>
    {#if showLabel}
      <Meter.Label id={labelId}>Battery level</Meter.Label>
    {/if}
  </Meter.Root>
  <button type="button" onclick={() => (labelId = 'label-b')}>Change id</button>
  <button type="button" onclick={() => (showLabel = false)}>Remove label</button>
{/if}
