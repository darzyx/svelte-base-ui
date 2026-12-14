<script lang="ts">
  import { untrack } from 'svelte';

  let { useContext }: { useContext: () => unknown } = $props();
  untrack(() => useContext)();
</script>
