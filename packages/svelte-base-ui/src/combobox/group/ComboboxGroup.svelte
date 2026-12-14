<script lang="ts" generics="Item = any">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import {
    setComboboxGroupContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxGroupProps } from '../types.js';

  let {
    items,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxGroupProps<Item> = $props();

  const store = useComboboxRootContext(true);
  let labelId = $state<string | undefined>(undefined);

  setComboboxGroupContext({
    get items() {
      return items;
    },
    setLabelId(id) {
      untrack(() => {
        labelId = id;
      });
    },
    clearLabelId(id) {
      untrack(() => {
        if (labelId === id) {
          labelId = undefined;
        }
      });
    },
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([
    {
      role: store?.grid ? 'rowgroup' : 'group',
      'aria-labelledby': labelId,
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
  {@render children?.()}
</Render>
