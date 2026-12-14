<script lang="ts">
  import { Combobox } from '../../index.js';
  import { useComboboxRootContext } from '../../ComboboxContext.svelte.js';

  let {
    mode = 'all',
  }: {
    mode?: 'all' | 'windowed' | 'explicit-index' | 'probe';
  } = $props();

  const items = Combobox.useFilteredItems<string>();
  const store = useComboboxRootContext();
  let snapshot = $state('');
</script>

{#if mode === 'probe'}
  <button
    type="button"
    data-testid="refresh-list-ref"
    onclick={() => {
      const list = store.getListElements();
      snapshot = Array.from(
        { length: list.length },
        (_, idx) => list[idx]?.textContent?.trim() ?? '',
      ).join('|');
    }}
  >
    {snapshot}
  </button>
{:else if mode === 'windowed'}
  {#each items.current.slice(2, 4) as entry (entry)}
    <Combobox.Item value={entry}>{entry}</Combobox.Item>
  {/each}
{:else if mode === 'explicit-index'}
  {#each items.current as entry, idx (entry)}
    <Combobox.Item value={entry} index={idx}>{entry}</Combobox.Item>
  {/each}
{:else}
  {#each items.current as entry (entry)}
    <Combobox.Item value={entry}>{entry}</Combobox.Item>
  {/each}
{/if}
