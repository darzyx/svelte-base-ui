# Autocomplete

A free-text input enhanced with filterable suggestions in a popup listbox.

## Usage

```svelte
<script lang="ts">
  import { Autocomplete } from 'svelte-base-ui/autocomplete';

  const suggestions = ['Svelte 5', 'TypeScript', 'Playwright', 'Floating UI'];
  let value = $state('');
</script>

<Autocomplete.Root items={suggestions} bind:value>
  <Autocomplete.Input placeholder="Search docs…" />
  <Autocomplete.Clear />
  <Autocomplete.Portal>
    <Autocomplete.Positioner sideOffset={4}>
      <Autocomplete.Popup>
        <Autocomplete.Empty>No suggestions</Autocomplete.Empty>
        <Autocomplete.List>
          {#snippet item(entry)}
            <Autocomplete.Item value={entry}>{entry}</Autocomplete.Item>
          {/snippet}
        </Autocomplete.List>
      </Autocomplete.Popup>
    </Autocomplete.Positioner>
  </Autocomplete.Portal>
</Autocomplete.Root>
```

## Props (`Autocomplete.Root`)

- `mode`: `'list' | 'both' | 'inline' | 'none'` (default `'list'`) — controls list filtering, `aria-autocomplete`, and keyboard inline completion preview (`'inline'` and `'both'` preview the highlighted item label in the input without mutating the filter query; `'none'` and `'inline'` keep all items unfiltered).
- `items`, `filteredItems`, `filter`, `value` / `defaultValue`, `onValueChange`, `open` / `defaultOpen`, `onOpenChange`, `autoHighlight`, `openOnInputClick`, `disabled`, `readOnly`, `required`, `modal`, `limit`.
