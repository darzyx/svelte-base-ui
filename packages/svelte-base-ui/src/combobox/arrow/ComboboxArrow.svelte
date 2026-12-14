<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    useComboboxPositionerContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxArrowProps, ComboboxArrowState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxArrowProps = $props();

  const store = useComboboxRootContext();
  const positioner = useComboboxPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      positioner.setArrowElement(node);
    });
    return () => {
      untrack(() => {
        positioner.setArrowElement(null);
      });
    };
  };

  const componentState = $derived<ComboboxArrowState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    uncentered: positioner.arrowUncentered,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
      style: positioner.arrowStyles,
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
  attachment={arrowAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
