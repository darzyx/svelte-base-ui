<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createAnchorPositioning } from '../../internals/createAnchorPositioning.svelte.js';
  import { createFloatingNodeId, FloatingNode } from '../../floating/index.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import { POPUP_COLLISION_AVOIDANCE } from '../../utils/popups/popupOpenState.js';
  import { usePopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import {
    setPreviewCardPositionerContext,
    usePreviewCardRootContext,
  } from '../root/PreviewCardContext.svelte.js';
  import { createInlineMiddleware } from '../utils/inlineRect.js';
  import type { PreviewCardPositionerProps, PreviewCardPositionerState } from '../types.js';

  let {
    anchor,
    positionMethod = 'absolute',
    side = 'bottom',
    align = 'center',
    sideOffset = 0,
    alignOffset = 0,
    collisionBoundary = 'clipping-ancestors',
    collisionPadding = 5,
    collisionAvoidance = POPUP_COLLISION_AVOIDANCE,
    sticky = false,
    arrowPadding = 5,
    disableAnchorTracking = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PreviewCardPositionerProps = $props();

  const store = usePreviewCardRootContext();
  const portalContext = usePopupPortalContext();
  if (!portalContext) {
    throw new Error('Base UI: <PreviewCard.Portal> is missing.');
  }
  const generatedNodeId = $props.id();
  const nodeId = createFloatingNodeId(`${generatedNodeId}-node`);
  const keepMounted = $derived(portalContext.keepMounted);
  const inlineMiddleware = createInlineMiddleware(store.context.inlineRectCoordsRef);

  const positioning = createAnchorPositioning({
    floatingRootContext: store.floatingRootContext,
    mounted: () => store.mounted,
    keepMounted: () => keepMounted,
    anchor: () => anchor,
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
    adaptiveOrigin: () => store.adaptiveOrigin,
    inline: () => inlineMiddleware,
    nodeId: () => nodeId,
  });

  $effect(() => {
    void store.activeTriggerId;
    if (store.open && store.mounted) {
      positioning.update();
    }
  });

  setPreviewCardPositionerContext({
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
      store.setPositionerElement(node);
      if (store.mounted) {
        store.floatingRootContext.setFloatingElement(node);
      }
    });
    return () => {
      untrack(() => {
        if (store.positionerElement === node) {
          store.setPositionerElement(null);
        }
        if (store.floatingRootContext.floatingElement === node) {
          store.floatingRootContext.setFloatingElement(null);
        }
      });
    };
  };

  const componentState = $derived<PreviewCardPositionerState>({
    open: store.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
    instant: store.instantType,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      inert: inertValue(!store.open),
      style: {
        ...positioning.positionerStyles,
        pointerEvents: !store.open ? 'none' : undefined,
      },
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

<FloatingNode id={nodeId}>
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
</FloatingNode>
