<script lang="ts">
  import { useComboboxRootContext } from '../../ComboboxContext.svelte.js';

  const store = useComboboxRootContext();
</script>

<button type="button" onclick={() => store.setHighlightedEntry(null, 'none')}>
  Clear highlight
</button>
