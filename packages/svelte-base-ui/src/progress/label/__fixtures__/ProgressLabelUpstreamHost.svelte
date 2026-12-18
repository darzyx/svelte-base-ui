<script lang="ts">
  import { Progress } from '../../index.js';

  interface Props {
    scenario?: 'dynamic' | 'render-custom-id' | 'render-remove-id';
  }

  let { scenario = 'dynamic' }: Props = $props();

  let labelId = $state('label-a');
  let showLabel = $state(true);
</script>

{#if scenario === 'render-custom-id'}
  <Progress.Root value={30}>
    <Progress.Label>
      {#snippet render(props)}
        <span {...props} id="custom">Upload</span>
      {/snippet}
    </Progress.Label>
  </Progress.Root>
{:else if scenario === 'render-remove-id'}
  <Progress.Root value={30}>
    <Progress.Label>
      {#snippet render(props)}
        <span {...props} id={undefined}>Upload</span>
      {/snippet}
    </Progress.Label>
  </Progress.Root>
{:else}
  <Progress.Root value={40}>
    {#if showLabel}
      <Progress.Label id={labelId}>Upload progress</Progress.Label>
    {/if}
  </Progress.Root>
  <button type="button" onclick={() => (labelId = 'label-b')}>Change id</button>
  <button type="button" onclick={() => (showLabel = false)}>Remove label</button>
{/if}
