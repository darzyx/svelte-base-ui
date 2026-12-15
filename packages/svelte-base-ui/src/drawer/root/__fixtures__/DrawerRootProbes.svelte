<script lang="ts">
  import { useDrawerRootContext } from '../../DrawerContext.svelte.js';

  let {
    mode,
  }: {
    mode: 'active-snap' | 'context-controls' | 'progress-probe' | 'progress-controls' | 'missing';
  } = $props();

  const ctx = useDrawerRootContext();
  let progress = $state(ctx.nestedSwipeProgressStore.getSnapshot());

  $effect(() => {
    if (mode === 'progress-probe') {
      progress = ctx.nestedSwipeProgressStore.getSnapshot();
      return ctx.nestedSwipeProgressStore.subscribe(() => {
        progress = ctx.nestedSwipeProgressStore.getSnapshot();
      });
    }
    return undefined;
  });
</script>

{#if mode === 'active-snap'}
  <div data-testid="active-snap">{String(ctx.activeSnapPoint)}</div>
{:else if mode === 'context-controls'}
  <output data-testid="context-active-snap-point">{String(ctx.activeSnapPoint)}</output>
  <button type="button" onclick={() => ctx.setActiveSnapPoint('100px')}>
    Set canceled snap point
  </button>
  <button type="button" onclick={() => ctx.setActiveSnapPoint(999)}>
    Set invalid snap point
  </button>
{:else if mode === 'progress-probe'}
  <output data-testid="nested-swipe-progress">{progress}</output>
{:else if mode === 'progress-controls'}
  <button type="button" onclick={() => ctx.onNestedSwipeProgressChange(0.5)}>
    Set nested progress
  </button>
  <button type="button" onclick={() => ctx.onNestedSwipeProgressChange(Number.NaN)}>
    Set invalid nested progress
  </button>
{/if}
