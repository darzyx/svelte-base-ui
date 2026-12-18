<script lang="ts">
  import { Progress } from '../../index.js';

  interface Props {
    value: number | null;
    max?: number;
    format?: Intl.NumberFormatOptions;
    onRenderValue?: (formattedValue: string | null, rawValue: number | null) => void;
  }

  let { value, max, format, onRenderValue }: Props = $props();
</script>

<Progress.Root {value} {max} {format}>
  {#if onRenderValue}
    <Progress.Value data-testid="value">
      {#snippet children(formattedValue, rawValue)}
        {onRenderValue(formattedValue, rawValue) ?? ''}
      {/snippet}
    </Progress.Value>
  {:else}
    <Progress.Value data-testid="value" />
  {/if}
</Progress.Root>
