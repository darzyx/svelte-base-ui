<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverTitleProps, PopoverTitleState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLHeadingElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverTitleProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const root = usePopoverRootContext();

  $effect.pre(() => {
    root.setTitleId(id);
    return () => {
      if (root.titleId === id) {
        root.setTitleId(undefined);
      }
    };
  });

  const componentState: PopoverTitleState = {};
  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="h2"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
