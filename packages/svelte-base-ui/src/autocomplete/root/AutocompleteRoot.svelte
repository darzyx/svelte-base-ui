<script
  lang="ts"
  generics="Items extends readonly any[] = readonly any[], Item = AutocompleteLeafItem<Items>"
>
  import ComboboxRoot from '../../combobox/root/ComboboxRoot.svelte';
  import type { ComboboxStore } from '../../combobox/store/ComboboxStore.svelte.js';
  import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import AutocompleteStoreBridge from './AutocompleteStoreBridge.svelte';
  import type {
    AutocompleteLeafItem,
    AutocompleteRootChangeEventDetails,
    AutocompleteRootChangeEventReason,
    AutocompleteRootProps,
  } from '../types.js';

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
    onItemHighlighted,
    itemToStringValue,
    autoHighlight = false,
    keepHighlight = false,
    highlightItemOnHover = true,
    openOnInputClick = false,
    loopFocus = true,
    mode = 'list',
    inline = false,
    grid = false,
    virtualized = false,
    locale,
    form,
    submitOnItemClick = false,
    name,
    id,
    disabled = false,
    readOnly = false,
    required = false,
    modal = false,
    limit = -1,
    children,
  }: AutocompleteRootProps<Item, Items> = $props();

  const resolvedFilter = $derived(mode === 'inline' || mode === 'none' ? null : filter);

  let comboboxRootRef: { close: () => void; unmount: () => void } | undefined;
  let bridgeStore: ComboboxStore | null = null;
  let pendingItemPressSubmitValue: string | null = null;

  function handleStore(store: ComboboxStore | null): void {
    bridgeStore = store;
  }

  $effect.pre(() => {
    if (readOnly) {
      bridgeStore?.clearInlineInputValue();
    }
  });

  function handleValueChange(
    nextValue: string,
    eventDetails: BaseUIChangeEventDetails<AutocompleteRootChangeEventReason>,
  ): void {
    onValueChange?.(nextValue, eventDetails);
    if (
      submitOnItemClick &&
      eventDetails.reason === REASONS.itemPress &&
      !eventDetails.isCanceled
    ) {
      pendingItemPressSubmitValue = nextValue;
    }
  }

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails: AutocompleteRootChangeEventDetails,
  ): void {
    onOpenChange?.(nextOpen, eventDetails);
    if (
      submitOnItemClick &&
      !nextOpen &&
      eventDetails.reason === REASONS.itemPress &&
      pendingItemPressSubmitValue !== null
    ) {
      const committedValue = bridgeStore?.inputValue ?? pendingItemPressSubmitValue;
      pendingItemPressSubmitValue = null;
      const inputEl = bridgeStore?.inputElement ?? null;
      const doc = inputEl?.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
      const owningForm =
        (form && doc ? (doc.getElementById(form) as HTMLFormElement | null) : null) ??
        bridgeStore?.hiddenInputElement?.form ??
        inputEl?.form ??
        inputEl?.closest('form') ??
        null;
      if (owningForm) {
        if (inputEl && inputEl.value !== committedValue) {
          inputEl.value = committedValue;
        }
        if (typeof owningForm.requestSubmit === 'function') {
          owningForm.requestSubmit();
        }
      }
    }
  }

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
  filteredItems={filteredItems as any}
  filter={resolvedFilter}
  bind:value={
    () => value as any,
    (next) => {
      value = next as string | undefined;
    }
  }
  defaultValue={defaultValue as any}
  onValueChange={handleValueChange as any}
  bind:open
  {defaultOpen}
  onOpenChange={handleOpenChange}
  {onOpenChangeComplete}
  {onItemHighlighted}
  itemToStringLabel={itemToStringValue}
  {itemToStringValue}
  {autoHighlight}
  {keepHighlight}
  {highlightItemOnHover}
  {openOnInputClick}
  {loopFocus}
  {inline}
  {grid}
  {virtualized}
  {locale}
  {form}
  freeSolo={true}
  ariaAutoCompleteMode={mode}
  {name}
  {id}
  {disabled}
  {readOnly}
  {required}
  {modal}
  {limit}
>
  <AutocompleteStoreBridge onStore={handleStore} />
  {@render children?.()}
</ComboboxRoot>
