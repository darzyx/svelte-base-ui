<script lang="ts">
  import type { BaseUIComponentProps } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverTitleState {}
  export interface PopoverTitleProps
    extends BaseUIComponentProps<'h2', PopoverTitleState, HTMLHeadingElement> {}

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
  const internalProps = $derived([{ id }]);
</script>

<Render
  defaultTagName="h2"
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
