<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import {
    usePreviewCardPositionerContext,
    usePreviewCardRootContext,
  } from '../root/PreviewCardContext.svelte.js';
  import type { PreviewCardArrowProps, PreviewCardArrowState } from '../types.js';

  const arrowMapping: StateAttributesMapping<PreviewCardArrowState> = {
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
  }: PreviewCardArrowProps = $props();

  const store = usePreviewCardRootContext();
  const positioner = usePreviewCardPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    positioner.setArrowElement(node);
    return () => {
      positioner.setArrowElement(null);
    };
  };

  const componentState = $derived<PreviewCardArrowState>({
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
  stateAttributesMapping={arrowMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={arrowAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
