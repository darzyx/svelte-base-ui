<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { mergeCleanups } from '../../utils/mergeCleanups.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import { adaptiveOrigin } from '../../utils/adaptiveOriginMiddleware.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import {
    disableFocusInside,
    enableFocusInside,
    FloatingRootStore,
    isOutsideEvent,
  } from '../../floating/index.js';
  import {
    setNavigationMenuPositionerContext,
    useNavigationMenuPortalContext,
    useNavigationMenuRootContext,
    useNavigationMenuTreeContext,
  } from '../NavigationMenuContext.svelte.js';
  import { DROPDOWN_COLLISION_AVOIDANCE, POPUP_COLLISION_AVOIDANCE } from '../utils/constants.js';
  import { createNavigationMenuAnchorPositioning } from '../utils/createNavigationMenuAnchorPositioning.svelte.js';
  import { createNavigationMenuPopupSize } from '../popup/createNavigationMenuPopupSize.svelte.js';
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
  }: NavigationMenuPositionerProps = $props();

  const root = useNavigationMenuRootContext();
  const portalCtx = useNavigationMenuPortalContext();
  const nodeId = useNavigationMenuTreeContext();

  const resolvedCollisionAvoidance = $derived(
    collisionAvoidance ?? (root.nested ? POPUP_COLLISION_AVOIDANCE : DROPDOWN_COLLISION_AVOIDANCE),
  );

  const initialInstantTimeout = new Timeout();
  const resizeTimeout = new Timeout();

  // When the menu is initially open, disable the positioner's transition for one frame
  // so a default value does not animate in from the unpositioned portal state.
  let instant = $state(untrack(() => root.open));
  let needsInitialInstantReset = untrack(() => root.open);

  const positionerStore = new FloatingRootStore({
    open: () => root.open,
    transitionStatus: () => root.transitionStatus,
    nested: root.nested,
    syncOnly: true,
  });

  const domReference = $derived(
    root.floatingRootContext?.domReferenceElement ?? root.prevTriggerElementRef.current ?? null,
  );

  $effect.pre(() => {
    positionerStore.setDomReferenceElement(domReference);
  });

  const positioning = createNavigationMenuAnchorPositioning({
    floatingRootContext: positionerStore,
    mounted: () => root.mounted,
    keepMounted: () => portalCtx.keepMounted,
    anchor: () => anchor ?? domReference,
    positionMethod: () => positionMethod,
    side: () => side,
    align: () => align,
    sideOffset: () => sideOffset,
    alignOffset: () => alignOffset,
    collisionBoundary: () => collisionBoundary,
    collisionPadding: () => collisionPadding,
    collisionAvoidance: () => resolvedCollisionAvoidance,
    sticky: () => sticky,
    arrowPadding: () => arrowPadding,
    disableAnchorTracking: () => disableAnchorTracking,
    shift: () => ({ rootBoundary: 'layoutViewport' }),
    nodeId: () => nodeId,
    adaptiveOrigin: () => adaptiveOrigin,
  });

  // Owns the size variables of the positioner and the popup inside it.
  const popupSize = createNavigationMenuPopupSize({
    open: () => root.open,
    value: () => root.value,
    mounted: () => root.mounted,
    transitionStatus: () => root.transitionStatus,
    contentRef: root.currentContentRef,
  });

  // Sync floating context metadata back to active trigger's FloatingRootStore
  $effect.pre(() => {
    const activeCtx = root.floatingRootContext;
    if (activeCtx) {
      activeCtx.context.dataRef.current.floatingContext = positioning.context;
    }
  });

  $effect(() => {
    const posEl = root.positionerElement;
    if (!posEl) {
      return undefined;
    }

    function onFocus(event: FocusEvent): void {
      if (posEl && isOutsideEvent(event)) {
        const focusing = event.type === 'focusin';
        const manageFocus = focusing ? enableFocusInside : disableFocusInside;
        manageFocus(posEl);
      }
    }

    return mergeCleanups(
      addEventListener(posEl, 'focusin', onFocus, true),
      addEventListener(posEl, 'focusout', onFocus, true),
    );
  });

  $effect(() => {
    if (!root.open) {
      return undefined;
    }

    if (needsInitialInstantReset) {
      initialInstantTimeout.start(0, () => {
        needsInitialInstantReset = false;

        if (!resizeTimeout.isStarted()) {
          instant = false;
        }
      });
    }

    function handleResize(): void {
      flushSync(() => {
        instant = true;
      });

      resizeTimeout.start(100, () => {
        instant = false;
      });
    }

    const win = ownerWindow(root.positionerElement);
    return addEventListener(win, 'resize', handleResize);
  });

  $effect(() => () => {
    initialInstantTimeout.clear();
    resizeTimeout.clear();
  });

  setNavigationMenuPositionerContext({
    get side() {
      return positioning.side;
    },
    get align() {
      return positioning.align;
    },
    get anchorHidden() {
      return positioning.anchorHidden;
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
    setPopupSizeElement(el) {
      popupSize.setPopupElement(el);
    },
  });

  const positionerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      root.setPositionerElement(node);
      positionerStore.setFloatingElement(node);
      popupSize.setPositionerElement(node);
    });
    return () => {
      untrack(() => {
        if (root.positionerElement === node) {
          root.setPositionerElement(null);
        }
        if (positionerStore.floatingElement === node) {
          positionerStore.setFloatingElement(null);
        }
        popupSize.setPositionerElement(null);
      });
    };
  };

  const stateAttributesMapping = {
    ...popupStateMapping,
    instant(value: unknown) {
      return value ? { 'data-instant': '' } : null;
    },
  };

  const componentState = $derived<NavigationMenuPositionerState>({
    open: root.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
    instant,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !root.mounted,
      inert: !root.open ? true : undefined,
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
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={positionerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
