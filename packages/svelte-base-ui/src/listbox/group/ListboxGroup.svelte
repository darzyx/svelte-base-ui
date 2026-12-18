<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { setListboxGroupContext } from './ListboxGroupContext.svelte.js';
  import type { ListboxGroupProps, ListboxGroupState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ListboxGroupProps = $props();

  let labelId = $state<string | undefined>(undefined);

  setListboxGroupContext({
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

  const componentState: ListboxGroupState = {};
  const renderProps = $derived([
    {
      role: 'group',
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
