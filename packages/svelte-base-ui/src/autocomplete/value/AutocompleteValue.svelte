<script lang="ts">
  import { useComboboxRootContext } from '../../combobox/ComboboxContext.svelte.js';
  import type { AutocompleteValueProps } from '../types.js';

  let { children }: AutocompleteValueProps = $props();
  const store = useComboboxRootContext();
</script>

{#if children}
  {@render (children as any)(store.inputValue)}
{:else}
  {store.inputValue}
{/if}
