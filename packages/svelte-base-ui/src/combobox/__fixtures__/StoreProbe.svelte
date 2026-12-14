<script lang="ts">
  import { untrack } from 'svelte';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxStore } from '../store/ComboboxStore.svelte.js';

  let {
    onStore,
    onSnapshot,
  }: {
    onStore?: (store: ComboboxStore) => void;
    onSnapshot?: (snapshot: { inline: boolean; inputOwnsFormValue: boolean }) => void;
  } = $props();

  const store = useComboboxRootContext();
  untrack(() => onStore?.(store));

  $effect.pre(() => {
    onSnapshot?.({
      inline: store.inline,
      inputOwnsFormValue: store.inputOwnsFormValue,
    });
  });
</script>
