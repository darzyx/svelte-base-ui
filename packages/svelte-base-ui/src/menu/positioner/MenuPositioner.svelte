<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createAnchorPositioning } from '../../internals/createAnchorPositioning.svelte.js';
  import { createTriggerSwitchTransition } from '../../internals/createTriggerSwitchTransition.svelte.js';
  import { REASONS } from '../../internals/reasons.js';
  import { InternalBackdrop, useFloatingParentNodeId } from '../../floating/index.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { createAnchoredPopupScrollLock } from '../../utils/popups/createAnchoredPopupScrollLock.svelte.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import { POPUP_COLLISION_AVOIDANCE } from '../../utils/popups/popupOpenState.js';
  import { usePopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
  import { useContextMenuRootContext } from '../../context-menu/ContextMenuContext.svelte.js';
  import { setMenuPositionerContext, useMenuRootContext } from '../MenuContext.svelte.js';
  import type { MenuPositionerProps, MenuPositionerState } from '../types.js';

  const DROPDOWN_COLLISION_AVOIDANCE = {
    side: 'flip',
    align: 'shift',
    fallbackAxisSide: 'none',
  } as const;

  let {
    anchor,
    positionMethod = 'absolute',
    side: sideProp,
    align: alignProp,
    sideOffset = 0,
    alignOffset = 0,
    collisionBoundary = 'clipping-ancestors',
    collisionPadding = 5,
    collisionAvoidance: collisionAvoidanceProp,
    sticky = false,
    arrowPadding = 5,
    disableAnchorTracking = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuPositionerProps = $props();

  const store = useMenuRootContext();
  const menubarFromContext = useMenubarContext(true);
  const menubar = $derived(menubarFromContext ?? store.menubar);
  const contextMenuCtx = useContextMenuRootContext(true);
  const portalContext = usePopupPortalContext();
  if (portalContext == null) {
    throw new Error('Base UI: <Menu.Portal> is missing.');
  }
  const nodeId = useFloatingParentNodeId();

  const keepMounted = $derived(portalContext?.keepMounted ?? false);
  const isRootContextMenu = $derived(store.isContextMenu && !store.nested);
  const side = $derived(
    sideProp ??
      (store.nested
        ? 'inline-end'
        : menubar
          ? menubar.orientation === 'vertical'
            ? 'inline-end'
            : 'bottom'
          : 'bottom'),
  );
  const align = $derived(alignProp ?? (store.nested || menubar ? 'start' : 'center'));
  const collisionAvoidance = $derived(
    collisionAvoidanceProp ??
      (store.nested ? POPUP_COLLISION_AVOIDANCE : DROPDOWN_COLLISION_AVOIDANCE),
  );
  const menubarModal = $derived(Boolean(menubar) && !store.nested && Boolean(menubar?.modal));
  const popupModal = $derived(
    !menubar && !store.nested && store.modal && store.openChangeReason !== REASONS.triggerHover,
  );
  const shouldLockOrRenderBackdrop = $derived(menubarModal || popupModal);

  let internalBackdropEl = $state.raw<HTMLDivElement | null | undefined>(null);
  $effect.pre(() => {
    if (isRootContextMenu && contextMenuCtx) {
      contextMenuCtx.setInternalBackdropElement(internalBackdropEl ?? null);
      return () => {
        if (contextMenuCtx.internalBackdropElement === internalBackdropEl) {
          contextMenuCtx.setInternalBackdropElement(null);
        }
      };
    }
    return undefined;
  });

  createAnchoredPopupScrollLock({
    enabled: () => store.open && shouldLockOrRenderBackdrop,
    touchOpen: () => store.openMethod === 'touch',
    positionerElement: () => store.positionerElement,
    referenceElement: () => store.activeTriggerElement,
  });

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
    shift: () =>
      isRootContextMenu
        ? {
            crossAxis: !('side' in collisionAvoidance && collisionAvoidance.side === 'flip'),
            rootBoundary: 'layoutViewport',
          }
        : undefined,
    sticky: () => sticky,
    arrowPadding: () => arrowPadding,
    disableAnchorTracking: () => disableAnchorTracking,
    adaptiveOrigin: () => store.adaptiveOrigin,
    lazyFlip: () => (store.virtualFocus ? 'placement' : false),
    nodeId: () => nodeId ?? undefined,
    externalTree: store.context.floatingTreeRoot,
  });

  createTriggerSwitchTransition({
    store,
    domReference: () => store.floatingRootContext.domReferenceElement,
    positionerElement: () => store.positionerElement,
    open: () => store.open,
  });

  setMenuPositionerContext({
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
        if (store.positionerElement === node) store.setPositionerElement(null);
        if (store.floatingRootContext.floatingElement === node) {
          store.floatingRootContext.setFloatingElement(null);
        }
      });
    };
  };

  const componentState = $derived<MenuPositionerState>({
    open: store.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
    nested: store.nested,
    instant: store.instantType,
  });

  const showInternalBackdrop = $derived(store.mounted && shouldLockOrRenderBackdrop);
  const backdropCutout = $derived(
    store.isContextMenu
      ? null
      : menubar && !store.nested
        ? menubar.menubarElement
        : store.activeTriggerElement,
  );

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      'data-rootownerid': store.rootId,
      style: {
        ...positioning.positionerStyles,
        pointerEvents: !store.open
          ? 'none'
          : store.openChangeReason === REASONS.triggerHover
            ? 'auto'
            : undefined,
      },
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
    restProps,
  ]);
</script>

{#if showInternalBackdrop}
  <InternalBackdrop
    bind:ref={internalBackdropEl}
    inert={inertValue(!store.open)}
    cutout={backdropCutout}
  />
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
