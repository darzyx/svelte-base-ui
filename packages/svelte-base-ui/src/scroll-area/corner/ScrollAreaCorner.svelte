<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { useScrollAreaRootContext } from '../ScrollAreaContext.svelte.js';
  import type { ScrollAreaCornerProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: ScrollAreaCornerProps = $props();

  const area = useScrollAreaRootContext();

  const renderProps = $derived([
    {
      role: 'presentation',
      style: {
        position: 'absolute',
        bottom: 0,
        insetInlineEnd: 0,
        width: 'var(--scroll-area-corner-width)',
        height: 'var(--scroll-area-corner-height)',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  enabled={!area.cornerHidden}
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
