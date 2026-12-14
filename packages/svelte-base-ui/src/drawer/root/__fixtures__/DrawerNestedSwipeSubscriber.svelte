<script lang="ts">
  import { useDrawerRootContext } from '../../DrawerContext.svelte.js';

  let { onChange }: { onChange: () => void } = $props();
  const { nestedSwipeProgressStore } = useDrawerRootContext();

  $effect(() => nestedSwipeProgressStore.subscribe(onChange));
</script>
