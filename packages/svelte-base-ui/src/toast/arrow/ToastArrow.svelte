<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useToastPositionerContext } from '../ToastContext.svelte.js';
  import type { ToastArrowProps, ToastArrowState } from '../types.js';

  const arrowMapping: StateAttributesMapping<ToastArrowState> = {
    uncentered(value) {
      return value ? { 'data-uncentered': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ToastArrowProps = $props();

  const positioner = useToastPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    positioner.setArrowElement(node);
    return () => positioner.setArrowElement(null);
  };

  const componentState = $derived<ToastArrowState>({
    side: positioner.side,
    align: positioner.align,
    uncentered: positioner.arrowUncentered,
  });

  const renderProps = $derived([
    {
      'aria-hidden': true,
      style: positioner.arrowStyles,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={arrowMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={arrowAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
