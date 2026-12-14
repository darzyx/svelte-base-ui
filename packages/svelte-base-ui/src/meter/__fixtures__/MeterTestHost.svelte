<script lang="ts">
  import { Meter } from '../index.js';

  let {
    value = 60,
    min = 0,
    max = 100,
  }: { value?: number; min?: number; max?: number } = $props();
</script>

<Meter.Root {value} {min} {max} data-testid="root">
  <Meter.Label data-testid="label">Storage</Meter.Label>
  <Meter.Track data-testid="track">
    <Meter.Indicator data-testid="indicator" />
  </Meter.Track>
  <Meter.Value data-testid="value" />
</Meter.Root>
