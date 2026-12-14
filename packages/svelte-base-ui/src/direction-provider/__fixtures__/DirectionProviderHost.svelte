<script lang="ts">
  import { DirectionProvider, useDirection, type TextDirection } from '../index.js';

  let {
    wrapped = true,
    direction,
  }: {
    wrapped?: boolean;
    direction?: TextDirection;
  } = $props();
</script>

{#snippet probe()}
  {@const dir = useDirection()}
  <span data-testid="direction">{dir.current}</span>
{/snippet}

{#if wrapped}
  <DirectionProvider {direction}>
    {@render probe()}
  </DirectionProvider>
{:else}
  {@render probe()}
{/if}
