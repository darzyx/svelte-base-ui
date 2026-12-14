<script lang="ts" generics="Item = any">
  import ComboboxRoot from '../../combobox/root/ComboboxRoot.svelte';
  import type { AutocompleteRootProps } from '../types.js';

  let {
    items,
    filteredItems,
    filter,
    value = $bindable<string | undefined>(),
    defaultValue = '',
    onValueChange,
    open = $bindable<boolean | undefined>(),
    defaultOpen = false,
    onOpenChange,
    onOpenChangeComplete,
    itemToStringValue,
    autoHighlight = false,
    highlightItemOnHover = true,
    openOnInputClick = false,
    inline = false,
    name,
    id,
    disabled = false,
    readOnly = false,
    required = false,
    modal = false,
    limit = -1,
    children,
  }: AutocompleteRootProps<Item> = $props();

  let comboboxRootRef: { close: () => void; unmount: () => void } | undefined;

  export function close(): void {
    comboboxRootRef?.close();
  }

  export function unmount(): void {
    comboboxRootRef?.unmount();
  }
</script>

<ComboboxRoot
  bind:this={comboboxRootRef}
  {items}
  {filteredItems}
  {filter}
  bind:value
  {defaultValue}
  {onValueChange}
  bind:open
  {defaultOpen}
  {onOpenChange}
  {onOpenChangeComplete}
  itemToStringLabel={itemToStringValue}
  {itemToStringValue}
  {autoHighlight}
  {highlightItemOnHover}
  {openOnInputClick}
  {inline}
  freeSolo={true}
  {name}
  {id}
  {disabled}
  {readOnly}
  {required}
  {modal}
  {limit}
>
  {@render children?.()}
</ComboboxRoot>
