# Select

A common form component for choosing a predefined value (or multiple values) in a dropdown menu.

## Usage

```svelte
<script lang="ts">
  import { Select } from 'svelte-base-ui/select';

  let value = $state<string | null>('apple');
</script>

<Select.Root bind:value>
  <Select.Label>Favorite fruit</Select.Label>
  <Select.Trigger>
    <Select.Value placeholder="Choose a fruit…" />
    <Select.Icon />
  </Select.Trigger>
  <Select.Portal>
    <Select.Positioner sideOffset={6}>
      <Select.Popup>
        <Select.ScrollUpArrow />
        <Select.List>
          <Select.Item value="apple">
            <Select.ItemText>Apple</Select.ItemText>
            <Select.ItemIndicator>✓</Select.ItemIndicator>
          </Select.Item>
          <Select.Item value="banana">
            <Select.ItemText>Banana</Select.ItemText>
            <Select.ItemIndicator>✓</Select.ItemIndicator>
          </Select.Item>
        </Select.List>
        <Select.ScrollDownArrow />
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
</Select.Root>
```

## Filterable Select

Wrap `Select.Root` in `Select.FilterProvider` and render `Select.Input`, `Select.Clear`, and `Select.Empty` inside the popup to filter options as you type:

```svelte
<script lang="ts">
  import { Select } from 'svelte-base-ui/select';

  let value = $state<string | null>(null);
  let query = $state('');
</script>

<Select.FilterProvider bind:value={query}>
  <Select.Root bind:value>
    <Select.Trigger>
      <Select.Value placeholder="Search fruits…" />
      <Select.Icon />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner sideOffset={6}>
        <Select.Popup>
          <Select.Input placeholder="Filter…" />
          <Select.Clear aria-label="Clear filter">×</Select.Clear>
          <Select.Empty>No matches</Select.Empty>
          <Select.List>
            <Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
            <Select.Item value="banana"><Select.ItemText>Banana</Select.ItemText></Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</Select.FilterProvider>
```
