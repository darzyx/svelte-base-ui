<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { setMenuGroupContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import { createFilterGroup } from '../filter/createFilterGroup.svelte.js';
  import type { MenuGroupProps } from '../types.js';

  let {
    hidden: hiddenProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuGroupProps = $props();

  const store = useMenuRootContext(true);
  const filterGroup = createFilterGroup(store);

  let labelId = $state<string | undefined>(undefined);

  setMenuGroupContext({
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
