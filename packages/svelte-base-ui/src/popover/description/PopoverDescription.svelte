<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import type { PopoverDescriptionProps, PopoverDescriptionState } from '../types.js';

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
  const root = usePopoverRootContext();

  $effect.pre(() => {
    root.setDescriptionId(id);
    return () => {
      if (root.descriptionId === id) {
        root.setDescriptionId(undefined);
      }
    };
  });

  const componentState: PopoverDescriptionState = {};
  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="p"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
