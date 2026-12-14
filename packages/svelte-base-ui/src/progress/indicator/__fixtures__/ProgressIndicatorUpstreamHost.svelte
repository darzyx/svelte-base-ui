<script lang="ts">
  import { Progress } from '../../index.js';

  interface Props {
    value: number | null;
    asSpan?: boolean;
  }

  let { value, asSpan = false }: Props = $props();
</script>

<Progress.Root {value}>
  <Progress.Track>
    {#if asSpan}
      <Progress.Indicator data-testid="indicator">
        {#snippet render(props)}
          <span {...props}></span>
        {/snippet}
      </Progress.Indicator>
    {:else}
      <Progress.Indicator data-testid="indicator" />
    {/if}
  </Progress.Track>
</Progress.Root>
