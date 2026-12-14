<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { setMenuGroupContext } from '../MenuContext.svelte.js';
  import type { MenuGroupProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuGroupProps = $props();

  let labelId = $state<string | undefined>(undefined);

  setMenuGroupContext({
    setLabelId(id) {
      untrack(() => {
        labelId = id;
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
