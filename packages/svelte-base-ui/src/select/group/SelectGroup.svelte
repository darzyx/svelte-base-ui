<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { setSelectGroupContext, useSelectRootContext } from '../SelectContext.svelte.js';
  import { createSelectFilterGroup } from '../filter/createSelectFilterGroup.svelte.js';
  import type { SelectGroupProps } from '../types.js';

  let {
    hidden: hiddenProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SelectGroupProps = $props();

  const store = useSelectRootContext(true);
  const filterGroup = createSelectFilterGroup(store);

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
      hidden: filterGroup.hidden || hiddenProp || undefined,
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
