# Listbox (Preview)

> [!NOTE]
> Preview API — matches upstream `ListboxPreview` in `mui/base-ui@v1.10.0`. The API may change in future releases.

An accessible inline list of selectable options supporting single, multiple, and opt-in multi-selection, roving tabindex, keyboard navigation, and typeahead.

## Usage

```svelte
<script lang="ts">
  import { ListboxPreview as Listbox } from 'svelte-base-ui/listbox';

  let value = $state<string | null>('apple');
</script>

<Listbox.Root bind:value>
  <Listbox.Label>Favorite fruit</Listbox.Label>
  <Listbox.List>
    <Listbox.Item value="apple">
      Apple
      <Listbox.ItemIndicator>✓</Listbox.ItemIndicator>
    </Listbox.Item>
    <Listbox.Item value="banana">
      Banana
      <Listbox.ItemIndicator>✓</Listbox.ItemIndicator>
    </Listbox.Item>
    <Listbox.Item value="cherry">
      Cherry
      <Listbox.ItemIndicator>✓</Listbox.ItemIndicator>
    </Listbox.Item>
  </Listbox.List>
</Listbox.Root>
```

## Parts

- `ListboxPreview.Root`: Manages selection (`value` / `defaultValue` / `onValueChange`), `multiple` (`false | true | 'opt-in'`), `activateOnFocus`, `orientation`, `disabled`, and `onItemHighlighted`.
- `ListboxPreview.Label`: Accessible label associated with `ListboxPreview.List` without interfering with an enclosing `Field`.
- `ListboxPreview.List`: The `role="listbox"` container handling keyboard navigation, typeahead, and roving focus.
- `ListboxPreview.Group` & `ListboxPreview.GroupLabel`: Semantic option groups with `aria-labelledby`.
- `ListboxPreview.Item`: Individual `role="option"` item supporting `value`, `label`, `disabled`, and `render` snippets.
- `ListboxPreview.ItemIndicator`: Renders when the item is selected, with `keepMounted` and CSS transition support.
