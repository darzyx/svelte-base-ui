<script lang="ts">
  import { untrack } from 'svelte';
  import { useDrawerProviderContext, useDrawerRootContext } from '../../DrawerContext.svelte.js';

  let {
    mode,
    value,
    onLayoutEffect,
    onPassiveEffect,
    onPassiveCleanup,
  }: {
    mode:
      'passive-update' | 'nested-progress-control' | 'provider-state-control' | 'teardown-boundary';
    value?: unknown;
    onLayoutEffect?: () => void;
    onPassiveEffect?: (v: unknown) => void;
    onPassiveCleanup?: (v: unknown) => void;
  } = $props();

  const initialMode = untrack(() => mode);
  const drawer = initialMode === 'nested-progress-control' ? useDrawerRootContext() : null;
  const provider = initialMode === 'provider-state-control' ? useDrawerProviderContext() : null;

  $effect.pre(() => {
    const _v = value;
    void _v;
    if (mode === 'passive-update') {
      onLayoutEffect?.();
    }
    if (mode === 'teardown-boundary') {
      return () => {
        onLayoutEffect?.();
      };
    }
    return undefined;
  });

  $effect(() => {
    const current = value;
    if (mode === 'passive-update') {
      onPassiveEffect?.(current);
      return () => {
        onPassiveCleanup?.(current);
      };
    }
    if (mode === 'teardown-boundary') {
      return () => {
        onPassiveCleanup?.(current);
      };
    }
    return undefined;
  });
</script>

{#if mode === 'nested-progress-control' && drawer}
  <button type="button" onclick={() => drawer.onNestedSwipeProgressChange(0.5)}>
    Set nested progress
  </button>
{:else if mode === 'provider-state-control' && provider}
  <button
    type="button"
    onclick={() =>
      provider.visualStateStore.set({
        swipeProgress: 0.5,
        frontmostHeight: 100,
      })}
  >
    Set provider state
  </button>
{/if}
