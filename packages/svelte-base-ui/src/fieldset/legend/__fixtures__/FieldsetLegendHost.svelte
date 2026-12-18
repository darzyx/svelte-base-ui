<script lang="ts">
  import { Fieldset } from '../../index.js';

  let {
    scenario,
    customLegendId,
  }: {
    scenario:
      | 'auto-labelledby'
      | 'custom-id'
      | 'dynamic-id'
      | 'disabled'
      | 'update-and-clear'
      | 'outside-root'
      | 'ssr-absent'
      | 'ssr-hydrate';
    customLegendId?: string | undefined;
  } = $props();

  let legendId = $state('legend-a');
  let showLegend = $state(true);
</script>

{#if scenario === 'auto-labelledby'}
  <Fieldset.Root>
    <Fieldset.Legend data-testid="legend">Legend</Fieldset.Legend>
  </Fieldset.Root>
{:else if scenario === 'custom-id'}
  <Fieldset.Root>
    <Fieldset.Legend id="legend-id" />
  </Fieldset.Root>
{:else if scenario === 'dynamic-id'}
  <Fieldset.Root>
    <Fieldset.Legend id={customLegendId}>Legend</Fieldset.Legend>
  </Fieldset.Root>
{:else if scenario === 'disabled'}
  <Fieldset.Root disabled>
    <Fieldset.Legend data-testid="legend">Legend</Fieldset.Legend>
  </Fieldset.Root>
{:else if scenario === 'update-and-clear'}
  <Fieldset.Root>
    {#if showLegend}
      <Fieldset.Legend id={legendId}>Legend</Fieldset.Legend>
    {/if}
  </Fieldset.Root>
  <button type="button" onclick={() => (legendId = 'legend-b')}>Change id</button>
  <button type="button" onclick={() => (showLegend = false)}>Remove legend</button>
{:else if scenario === 'outside-root'}
  <Fieldset.Legend />
{:else if scenario === 'ssr-absent'}
  <Fieldset.Root data-testid="fieldset" />
{:else if scenario === 'ssr-hydrate'}
  <Fieldset.Root data-testid="fieldset">
    <Fieldset.Legend data-testid="legend">Legend</Fieldset.Legend>
  </Fieldset.Root>
{/if}
