<script lang="ts">
  import { Progress } from '../../index.js';

  interface Props {
    value: number | null;
    format?: Intl.NumberFormatOptions;
    onRenderValue?: (formattedValue: string | null, rawValue: number | null) => void;
  }

  let { value, format, onRenderValue }: Props = $props();
</script>

<Progress.Root {value} {format}>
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
