<script lang="ts">
  import { Render } from '../use-render/index.js';
  import type { SeparatorProps, SeparatorState } from './types.js';

  let {
    orientation = 'horizontal',
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: SeparatorProps = $props();

  const componentState = $derived<SeparatorState>({ orientation });
  const renderProps = $derived([
    {
      role: 'separator',
      'aria-orientation': orientation,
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
