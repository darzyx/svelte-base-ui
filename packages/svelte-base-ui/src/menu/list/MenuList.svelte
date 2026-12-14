<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { MenuListProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuListProps = $props();

  const componentState: Record<string, never> = {};
  const renderProps = $derived([{ role: 'presentation' }, restProps]);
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
