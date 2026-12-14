<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import { usePopoverPositionerContext } from '../positioner/PopoverPositionerContext.svelte.js';
  import type { PopoverArrowProps, PopoverArrowState } from '../types.js';

  const arrowStateAttributesMapping: StateAttributesMapping<PopoverArrowState> = {
    ...popupStateMapping,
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
  }: PopoverArrowProps = $props();

  const store = usePopoverRootContext();
  const positioner = usePopoverPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    positioner.setArrowElement(node);
    return () => {
      positioner.setArrowElement(null);
    };
  };

  const componentState = $derived<PopoverArrowState>({
    open: store.open,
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
  stateAttributesMapping={arrowStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={arrowAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
