<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { Alignment, Side } from '@floating-ui/dom';
  import type { BaseUIComponentProps } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import {
    transitionStatusMapping,
    type TransitionStatus,
  } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';

  export interface PopoverPopupState {
    open: boolean;
    side: Side;
    align: Alignment | 'center';
    transitionStatus: TransitionStatus;
  }

  export interface PopoverPopupProps
    extends BaseUIComponentProps<'div', PopoverPopupState, HTMLDivElement> {}

  const popupStateMapping: StateAttributesMapping<PopoverPopupState> = {
    ...transitionStatusMapping,
    open(value) {
      return value ? { 'data-open': '' } : { 'data-closed': '' };
    },
  };

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverPopupProps = $props();

  const root = usePopoverRootContext();

  const popupAttachment: Attachment<HTMLDivElement> = (node) => {
    root.setPopupElement(node);
    return () => {
      if (root.popupElement === node) {
        root.setPopupElement(null);
      }
    };
  };

  const componentState = $derived<PopoverPopupState>({
    open: root.open,
    side: root.side,
    align: root.align,
    transitionStatus: root.transitionStatus,
  });

  const internalProps = $derived([
    {
      id: root.popupId,
      role: 'dialog',
      tabindex: -1,
      'aria-labelledby': root.titleId,
      'aria-describedby': root.descriptionId,
    },
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={popupAttachment}
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>
