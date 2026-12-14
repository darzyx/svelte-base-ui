<script lang="ts">
  import type { BaseUIComponentProps } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverDescriptionState {}
  export interface PopoverDescriptionProps
    extends BaseUIComponentProps<'p', PopoverDescriptionState, HTMLParagraphElement> {}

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
  const internalProps = $derived([{ id }]);
</script>

<Render
  defaultTagName="p"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
