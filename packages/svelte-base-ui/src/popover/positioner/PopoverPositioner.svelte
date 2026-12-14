<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createAnchorPositioning } from '../../internals/createAnchorPositioning.svelte.js';
  import {
    InternalBackdrop,
    useFloatingParentNodeId,
  } from '../../floating/index.js';
  import { createAnchoredPopupScrollLock } from '../../utils/popups/createAnchoredPopupScrollLock.svelte.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import { setPopoverPositionerContext } from './PopoverPositionerContext.svelte.js';
  import type { PopoverPositionerProps, PopoverPositionerState } from '../types.js';

  let {
    anchor,
    positionMethod = 'absolute',
    side = 'bottom',
    align = 'center',
    sideOffset = 0,
    alignOffset = 0,
    collisionBoundary = 'clipping-ancestors',
    collisionPadding = 5,
    collisionAvoidance,
    sticky = false,
    arrowPadding = 5,
    disableAnchorTracking = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverPositionerProps = $props();

  const store = usePopoverRootContext();
  const nodeId = useFloatingParentNodeId();

  createAnchoredPopupScrollLock({
    open: () => store.open,
    modal: () => store.modal,
    openMethod: () => store.openMethod,
    referenceElement: () => store.activeTriggerElement,
  });

  const positioning = createAnchorPositioning({
    floatingRootContext: store.floatingRootContext,
    mounted: () => store.mounted,
    anchor: () => anchor,
    positionMethod: () => positionMethod,
    side: () => side,
    align: () => align,
    sideOffset: () => sideOffset,
    alignOffset: () => alignOffset,
    collisionBoundary: () => collisionBoundary,
    collisionPadding: () => collisionPadding,
    collisionAvoidance: () => collisionAvoidance ?? { side: 'flip', align: 'flip', fallbackAxisSide: 'end' },
    sticky: () => sticky,
    arrowPadding: () => arrowPadding,
    disableAnchorTracking: () => disableAnchorTracking,
    nodeId: () => nodeId ?? undefined,
  });

  setPopoverPositionerContext({
    get side() {
      return positioning.side;
    },
    get align() {
      return positioning.align;
    },
    get arrowStyles() {
      return positioning.arrowStyles;
    },
    get arrowUncentered() {
      return positioning.arrowUncentered;
    },
    setArrowElement: positioning.setArrowElement,
  });

  const positionerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.floatingRootContext.setFloatingElement(node);
    });
    return () => {
      untrack(() => {
        if (store.floatingRootContext.floatingElement === node) {
          store.floatingRootContext.setFloatingElement(null);
        }
      });
    };
  };

  const componentState = $derived<PopoverPositionerState>({
    open: store.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
    nested: store.nested,
  });

  const showInternalBackdrop = $derived(
    store.mounted && store.modal === true && store.openChangeReason !== 'trigger-hover',
  );

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      style: {
        ...positioning.positionerStyles,
        pointerEvents: !store.open ? 'none' : undefined,
      },
    },
    restProps,
  ]);
</script>

{#if showInternalBackdrop}
  <InternalBackdrop cutout={store.activeTriggerElement} />
{/if}
<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={positionerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
