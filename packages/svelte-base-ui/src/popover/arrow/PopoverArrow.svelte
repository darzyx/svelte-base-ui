<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { Alignment, Side } from '@floating-ui/dom';
  import type { BaseUIComponentProps, StyleProperties } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverArrowState {
    open: boolean;
    side: Side;
    align: Alignment | 'center';
    uncentered: boolean;
  }

  export interface PopoverArrowProps
    extends BaseUIComponentProps<'div', PopoverArrowState, HTMLDivElement> {}

  const arrowStateMapping: StateAttributesMapping<PopoverArrowState> = {
    open(value) {
      return value ? { 'data-open': '' } : { 'data-closed': '' };
    },
    uncentered(value) {
      return value ? { 'data-uncentered': '' } : null;
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverArrowProps = $props();

  const root = usePopoverRootContext();

  const arrowAttachment: Attachment<HTMLDivElement> = (node) => {
    root.setArrowElement(node);
    return () => {
      if (root.arrowElement === node) {
        root.setArrowElement(null);
      }
    };
  };

  const componentState = $derived<PopoverArrowState>({
    open: root.open,
    side: root.side,
    align: root.align,
    uncentered: root.arrowUncentered,
  });

  const arrowStyle = $derived.by<StyleProperties>(() => {
    const styles: StyleProperties = { position: 'absolute' };
    if (root.arrowX != null) {
      styles.left = `${root.arrowX}px`;
    }
    if (root.arrowY != null) {
      styles.top = `${root.arrowY}px`;
    }
    return styles;
  });

  const internalProps = $derived([
    {
      'aria-hidden': true,
      style: arrowStyle,
    },
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={arrowStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={arrowAttachment}
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
