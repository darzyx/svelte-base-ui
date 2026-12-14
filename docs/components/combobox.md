# Combobox

An input combined with a filterable listbox for selecting single or multiple predefined values, with optional chips, groups, and `Combobox.createItems()`.

## Usage

```svelte
<script lang="ts">
  import { Combobox } from 'svelte-base-ui/combobox';

  const fruits = ['Apple', 'Banana', 'Cherry', 'Date'];
  let value = $state<string | null>(null);
</script>

<Combobox.Root items={fruits} bind:value>
  <Combobox.Label>Fruit</Combobox.Label>
  <Combobox.InputGroup>
    <Combobox.Input placeholder="Search fruits…" />
    <Combobox.Clear />
    <Combobox.Trigger>
      <Combobox.Icon />
    </Combobox.Trigger>
  </Combobox.InputGroup>
  <Combobox.Portal>
    <Combobox.Positioner sideOffset={4}>
      <Combobox.Popup>
        <Combobox.Empty>No matching fruits</Combobox.Empty>
        <Combobox.List>
          {#snippet item(fruit)}
            <Combobox.Item value={fruit}>
              <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
              {fruit}
            </Combobox.Item>
          {/snippet}
        </Combobox.List>
      </Combobox.Popup>
    </Combobox.Positioner>
  </Combobox.Portal>
</Combobox.Root>
```
