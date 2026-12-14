<script lang="ts">
  import { Combobox } from '../../index.js';

  interface Props {
    totalItemsCount: number;
    windowStart: number;
    setWindowStart: (next: number) => void;
  }

  let { totalItemsCount, windowStart, setWindowStart }: Props = $props();
  const filteredItems = Combobox.useFilteredItems<string>();

  $effect(() => {
    if (filteredItems.current.length < totalItemsCount) {
      setWindowStart(0);
    }
  });
</script>

{#each filteredItems.current.slice(windowStart, windowStart + 10) as item, offset (item)}
  <Combobox.Item value={item} index={windowStart + offset}>
    {item}
  </Combobox.Item>
{/each}
