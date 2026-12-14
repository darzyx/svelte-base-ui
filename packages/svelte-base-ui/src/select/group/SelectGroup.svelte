<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { setSelectGroupContext } from '../SelectContext.svelte.js';
  import type { SelectGroupProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectGroupProps = $props();

  let labelId = $state<string | undefined>(undefined);

  setSelectGroupContext({
    setLabelId(id) {
      untrack(() => {
        labelId = typeof id === 'function' ? id(labelId) : id;
      });
    },
  });

  const componentState: Record<string, never> = {};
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
