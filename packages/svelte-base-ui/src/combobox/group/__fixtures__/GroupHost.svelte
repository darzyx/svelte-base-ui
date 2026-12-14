<script lang="ts">
  import { Combobox } from '../../index.js';

  let { label = 'Fruits', items = ['apple', 'banana'] }: { label?: string; items?: string[] } =
    $props();
</script>

<Combobox.Root open>
  <Combobox.Portal>
    <Combobox.Positioner>
      <Combobox.Group>
        <Combobox.GroupLabel>{label}</Combobox.GroupLabel>
        {#each items as item (item)}
          <Combobox.Item value={item}>{item}</Combobox.Item>
        {/each}
      </Combobox.Group>
    </Combobox.Positioner>
  </Combobox.Portal>
</Combobox.Root>
