<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createAnchorPositioning } from '../../internals/createAnchorPositioning.svelte.js';
  import { usePopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import {
    setNavigationMenuPositionerContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuPositionerProps, NavigationMenuPositionerState } from '../types.js';

  let {
    anchor,
    positionMethod = 'absolute',
    side = 'bottom',
    align = 'center',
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
  }: NavigationMenuPositionerProps = $props();

  const root = useNavigationMenuRootContext();
  const portalCtx = usePopupPortalContext();

  const positioning = createAnchorPositioning({
    floatingRootContext: root.floatingRootContext,
    mounted: () => root.mounted,
    keepMounted: () => portalCtx?.keepMounted ?? false,
    anchor: () => anchor ?? root.activeTriggerElement,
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
  });

  setNavigationMenuPositionerContext({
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
      root.setPositionerElement(node);
      root.floatingRootContext.setFloatingElement(node);
    });
    return () => {
      untrack(() => {
        if (root.positionerElement === node) {
          root.setPositionerElement(null);
        }
        if (root.floatingRootContext.floatingElement === node) {
          root.floatingRootContext.setFloatingElement(null);
        }
      });
    };
  };

  const componentState = $derived<NavigationMenuPositionerState>({
    open: root.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !root.mounted,
      style: {
        ...positioning.positionerStyles,
        ...(!root.open ? { pointerEvents: 'none' } : undefined),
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
