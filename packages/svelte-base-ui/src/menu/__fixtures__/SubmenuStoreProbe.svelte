<script lang="ts">
  import { untrack } from 'svelte';
  import { useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuStore } from '../store/MenuStore.svelte.js';

  let { onStore }: { onStore: (store: MenuStore<any>) => void } = $props();
  const store = useMenuRootContext();
  untrack(() => onStore(store));
</script>
