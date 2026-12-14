<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import type { ScrollAreaContentProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaContentProps = $props();
</script>

<Render
  defaultTagName="div"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[{ role: 'presentation', style: { minWidth: '100%' } }, restProps]}
>
  {@render children?.()}
</Render>
