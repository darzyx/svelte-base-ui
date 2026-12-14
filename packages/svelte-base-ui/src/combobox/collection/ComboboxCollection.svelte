<script lang="ts" generics="Item = any">
  import {
    useComboboxGroupContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxCollectionProps } from '../types.js';

  let { item: itemSnippet, children }: ComboboxCollectionProps<Item> = $props();

  const store = useComboboxRootContext();
  const group = useComboboxGroupContext(true);

  const items = $derived<readonly Item[]>(
    (group ? (group.items ?? []) : store.filteredItems) as readonly Item[],
  );
  const renderer = $derived(itemSnippet ?? children);
</script>

{#if renderer}
  {#each items as entry, index (index)}
    {@render renderer(entry, index)}
  {/each}
{/if}
