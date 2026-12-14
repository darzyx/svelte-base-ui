<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverDescriptionProps } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLParagraphElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverDescriptionProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const store = usePopoverRootContext();

  $effect.pre(() => {
    store.descriptionElementId = id;
    return () => {
      if (store.descriptionElementId === id) {
        store.descriptionElementId = undefined;
      }
    };
  });

  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="p"
  {render}
  state={{}}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
