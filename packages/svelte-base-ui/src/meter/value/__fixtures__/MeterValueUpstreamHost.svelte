<script lang="ts">
  import { Meter } from '../../index.js';

  interface Props {
    value: number;
    format?: Intl.NumberFormatOptions;
    onRenderValue?: (formattedValue: string, rawValue: number) => void;
  }

  let { value, format, onRenderValue }: Props = $props();
</script>

<Meter.Root {value} {format}>
  {#if onRenderValue}
    <Meter.Value data-testid="value">
      {#snippet children(formattedValue, rawValue)}
        {onRenderValue(formattedValue, rawValue) ?? ''}
      {/snippet}
    </Meter.Value>
  {:else}
    <Meter.Value data-testid="value" />
  {/if}
</Meter.Root>
