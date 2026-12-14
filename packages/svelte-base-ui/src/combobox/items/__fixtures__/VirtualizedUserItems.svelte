<script lang="ts">
  import { Combobox } from '../../index.js';

  let { sliceCount = 1 }: { sliceCount?: number } = $props();
  const filteredItems = Combobox.useFilteredItems<{ id: number; name: string }>();
</script>

{#each filteredItems.current.slice(0, sliceCount) as user (user.id)}
  <Combobox.Item value={user.id}>{user.name}</Combobox.Item>
{/each}
