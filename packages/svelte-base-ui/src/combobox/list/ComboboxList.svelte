<script lang="ts" generics="Item = any">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxListProps, ComboboxListState } from '../types.js';

  let {
    id: idProp,
    item: itemSnippet,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxListProps<Item> = $props();

  const store = useComboboxRootContext();

  const listAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setListElement(node);
    });
    return () => {
      untrack(() => {
        if (store.listElement === node) {
          store.setListElement(null);
        }
      });
    };
  };

  function onmousedown(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (store.disabled || store.readOnly) return;
    if (event.key === 'Enter') {
      if (store.selectHighlighted(event)) {
        event.preventDefault();
      }
    }
  }

  const componentState = $derived<ComboboxListState>({
    empty: store.isEmpty,
  });

  const keyedFilteredItems = $derived.by(() => {
    const seen = new Map<any, number>();
    return store.filteredItems.map((entry) => {
      const count = seen.get(entry) ?? 0;
      seen.set(entry, count + 1);
      return { entry, key: count === 0 ? entry : Symbol() };
    });
  });

  $effect.pre(() => {
    void store.filteredItems;
    store.markItemsDirty();
  });

  const renderProps = $derived([
    {
      id: idProp ?? store.floatingId,
      role: store.grid ? 'grid' : 'listbox',
      'aria-multiselectable': store.multiple ? 'true' : undefined,
      'aria-readonly': store.readOnly && !store.grid ? 'true' : undefined,
      onmousedown,
      onkeydown,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={listAttachment}
  props={renderProps}
>
  {#if itemSnippet}
    {#each keyedFilteredItems as row, index (row.key)}
      {@render itemSnippet(row.entry as Item, index)}
    {/each}
  {:else}
    {@render children?.()}
  {/if}
</Render>
