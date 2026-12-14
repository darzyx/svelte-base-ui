<script lang="ts">
  import { untrack } from 'svelte';
  import { useComboboxRootContext } from '../../combobox/ComboboxContext.svelte.js';
  import type { ComboboxStore } from '../../combobox/store/ComboboxStore.svelte.js';

  let { onStore }: { onStore: (store: ComboboxStore | null) => void } = $props();

  const store = useComboboxRootContext();
  untrack(() => {
    onStore(store);
  });

  $effect(() => {
    onStore(store);
    return () => {
      onStore(null);
    };
  });
</script>
