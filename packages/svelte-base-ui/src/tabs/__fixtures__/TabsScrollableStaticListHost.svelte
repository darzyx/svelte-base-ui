<script lang="ts">
  import { Tabs } from '../index.js';
</script>

<Tabs.Root defaultValue="3">
  <Tabs.List
    data-testid="list"
    style="overflow-x: auto; width: 100px; margin-left: 400px; border: 4px solid;"
  >
    <div style="display: flex; position: relative; border-left: 6px solid;">
      {#each ['1', '2', '3', '4', '5', '6'] as item (item)}
        <Tabs.Tab value={item} style="flex-shrink: 0; width: 80px;">
          {item}
        </Tabs.Tab>
      {/each}
    </div>
  </Tabs.List>
</Tabs.Root>
