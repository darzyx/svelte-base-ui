<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useFloatingParentNodeId } from '../../floating/index.js';
  import { createAnchorPositioning } from '../../internals/createAnchorPositioning.svelte.js';
  import { usePopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import {
    setComboboxPositionerContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import type { ComboboxPositionerProps, ComboboxPositionerState } from '../types.js';

  let {
    anchor,
    positionMethod = 'absolute',
    side = 'bottom',
    align = 'start',
    sideOffset = 0,
    alignOffset = 0,
    collisionBoundary = 'clipping-ancestors',
    collisionPadding = 5,
    collisionAvoidance = {
      fallbackAxisSide: 'start',
      side: 'flip',
      align: 'shift',
    },
    sticky = false,
    arrowPadding = 5,
    disableAnchorTracking = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxPositionerProps = $props();

  const store = useComboboxRootContext();
  const portalCtx = usePopupPortalContext();
  const nodeId = useFloatingParentNodeId();

  const positioning = createAnchorPositioning({
    floatingRootContext: store.floatingRootContext,
    mounted: () => store.mounted,
    keepMounted: () => portalCtx?.keepMounted ?? false,
    anchor: () => anchor ?? store.anchorElement,
    positionMethod: () => positionMethod,
    side: () => side,
    align: () => align,
    sideOffset: () => sideOffset,
    alignOffset: () => alignOffset,
    collisionBoundary: () => collisionBoundary,
    collisionPadding: () => collisionPadding,
    collisionAvoidance: () => collisionAvoidance,
    sticky: () => sticky,
    arrowPadding: () => arrowPadding,
    disableAnchorTracking: () => disableAnchorTracking,
    nodeId: () => nodeId ?? undefined,
  });

  setComboboxPositionerContext({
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
    setArrowElement(el) {
      positioning.setArrowElement(el);
    },
  });

  const positionerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      store.setPositionerElement(node);
    });
    return () => {
      untrack(() => {
        if (store.positionerElement === node) {
          store.setPositionerElement(null);
        }
      });
    };
  };

  const componentState = $derived<ComboboxPositionerState>({
    open: store.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      style: {
        ...positioning.positionerStyles,
        ...(!store.open ? { pointerEvents: 'none' } : undefined),
      },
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
  attachment={positionerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
