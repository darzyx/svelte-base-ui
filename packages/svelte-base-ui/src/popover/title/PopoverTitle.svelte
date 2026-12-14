<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverTitleProps } from '../types.js';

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
  const store = usePopoverRootContext();

  $effect.pre(() => {
    store.titleElementId = id;
    return () => {
      if (store.titleElementId === id) {
        store.titleElementId = undefined;
      }
    };
  });

  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="h2"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
