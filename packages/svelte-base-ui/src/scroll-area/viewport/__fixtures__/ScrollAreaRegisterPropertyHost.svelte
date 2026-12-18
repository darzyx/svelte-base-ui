<script lang="ts">
  import type { Component } from 'svelte';

  let {
    Root,
    Viewport,
    onLayoutEffect,
  }: {
    Root: Component<any>;
    Viewport: Component<any>;
    onLayoutEffect: () => void;
  } = $props();

  $effect(() => {
    onLayoutEffect();
  });
</script>

<Root>
  <Viewport />
</Root>
