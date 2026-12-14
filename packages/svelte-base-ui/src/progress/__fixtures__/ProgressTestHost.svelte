<script lang="ts">
  import { Progress } from '../index.js';

  let {
    value = 50,
    min = 0,
    max = 100,
    customValue = false,
  }: { value?: number | null; min?: number; max?: number; customValue?: boolean } = $props();
</script>

<Progress.Root {value} {min} {max} data-testid="root">
  <Progress.Label data-testid="label">Uploading</Progress.Label>
  <Progress.Track data-testid="track">
    <Progress.Indicator data-testid="indicator" />
  </Progress.Track>
  {#if customValue}
    <Progress.Value data-testid="value">
      {#snippet children(formatted, raw)}
        {formatted} ({raw})
      {/snippet}
    </Progress.Value>
  {:else}
    <Progress.Value data-testid="value" />
  {/if}
</Progress.Root>
