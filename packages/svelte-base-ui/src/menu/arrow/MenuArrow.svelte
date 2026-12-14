<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import {
    useMenuPositionerContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import type { MenuArrowProps, MenuArrowState } from '../types.js';

  const arrowMapping: StateAttributesMapping<MenuArrowState> = {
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
  }: MenuArrowProps = $props();

  const store = useMenuRootContext();
  const positioner = useMenuPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    positioner.setArrowElement(node);
    return () => {
      positioner.setArrowElement(null);
    };
  };

  const componentState = $derived<MenuArrowState>({
    open: store.open,
    side: positioner.side,
    align: positioner.align,
    uncentered: positioner.arrowUncentered,
  });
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
  props={[{ 'aria-hidden': 'true', style: positioner.arrowStyles }, restProps]}
>
  {@render children?.()}
</Render>
