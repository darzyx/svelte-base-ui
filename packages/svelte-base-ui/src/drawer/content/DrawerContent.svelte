<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { DrawerContentProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: DrawerContentProps = $props();
</script>

<Render
  defaultTagName="div"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
