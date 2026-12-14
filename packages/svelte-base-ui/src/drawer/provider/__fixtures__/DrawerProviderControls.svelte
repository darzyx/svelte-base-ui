<script lang="ts">
  import { useDrawerProviderContext } from '../../DrawerContext.svelte.js';

  let {
    manualDrawer,
    missingDrawer,
  }: {
    manualDrawer: object;
    missingDrawer: object;
  } = $props();

  const context = useDrawerProviderContext();
</script>

{#if context}
  <button type="button" onclick={() => context.setDrawerOpen(manualDrawer, true)}>
    Register open
  </button>
  <button type="button" onclick={() => context.setDrawerOpen(manualDrawer, false)}>
    Register closed
  </button>
  <button type="button" onclick={() => context.removeDrawer(manualDrawer)}>
    Remove registered
  </button>
  <button type="button" onclick={() => context.removeDrawer(missingDrawer)}>
    Remove missing
  </button>
  <button
    type="button"
    onclick={() => context.visualStateStore.set({ swipeProgress: 0.5, frontmostHeight: 120 })}
  >
    Set visual state
  </button>
  <button type="button" onclick={() => context.visualStateStore.set({ swipeProgress: 0 })}>
    Clear progress
  </button>
  <button type="button" onclick={() => context.visualStateStore.set({ frontmostHeight: 0 })}>
    Clear height
  </button>
  <button
    type="button"
    onclick={() =>
      context.visualStateStore.set({ swipeProgress: Number.NaN, frontmostHeight: Infinity })}
  >
    Set invalid visual state
  </button>
{/if}
