<script lang="ts" generics="Item = any">
  import { Render } from '../../use-render/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxListProps, ComboboxListState } from '../types.js';

  let {
    item: itemSnippet,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxListProps<Item> = $props();

  const store = useComboboxRootContext();

  const componentState = $derived<ComboboxListState>({
    empty: store.isEmpty,
  });

  const renderProps = $derived([
    {
      id: store.floatingId,
      role: 'listbox',
      'aria-multiselectable': store.multiple ? 'true' : undefined,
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
  props={renderProps}
>
  {#if itemSnippet}
    {#each store.filteredItems as entry, index (index)}
      {@render itemSnippet(entry as Item, index)}
    {/each}
  {:else}
    {@render children?.()}
  {/if}
</Render>
