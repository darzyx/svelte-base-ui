<script lang="ts">
  import { Meter } from '../../index.js';
  import type { StyleProperties } from '../../../types/index.js';

  interface Props {
    value: number;
    min?: number;
    max?: number;
    rootStyle?: StyleProperties;
  }

  let { value, min, max, rootStyle }: Props = $props();
</script>

<Meter.Root {value} {min} {max} style={rootStyle}>
  <Meter.Track>
    <Meter.Indicator data-testid="indicator" />
  </Meter.Track>
</Meter.Root>
