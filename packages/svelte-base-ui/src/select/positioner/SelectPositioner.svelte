<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { InternalBackdrop, useFloatingParentNodeId } from '../../floating/index.js';
  import { inertValue } from '../../utils/inertValue.js';
  import { createAnchorPositioning, type Side } from '../../internals/createAnchorPositioning.svelte.js';
  import { createAnchoredPopupScrollLock } from '../../utils/popups/createAnchoredPopupScrollLock.svelte.js';
  import { usePopupPortalContext } from '../../utils/popups/popupPortalContext.svelte.js';
  import {
    setSelectPositionerContext,
    useSelectRootContext,
  } from '../SelectContext.svelte.js';
  import type { SelectPositionerProps, SelectPositionerState } from '../types.js';

  let {
    anchor,
    positionMethod = 'absolute',
    side = 'bottom',
    align = 'center',
    sideOffset = 0,
    alignOffset = 0,
    alignItemWithTrigger = true,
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
  }: SelectPositionerProps = $props();

  const store = useSelectRootContext();
  const portalCtx = usePopupPortalContext();
  const nodeId = useFloatingParentNodeId();

  let controlledAlignItemWithTrigger = $state(untrack(() => alignItemWithTrigger));
  $effect.pre(() => {
    if (!store.mounted && controlledAlignItemWithTrigger !== alignItemWithTrigger) {
      controlledAlignItemWithTrigger = alignItemWithTrigger;
    }
  });

  const alignItemWithTriggerActive = $derived(
    store.mounted && controlledAlignItemWithTrigger && store.openMethod !== 'touch',
  );

  createAnchoredPopupScrollLock({
    enabled: () => (alignItemWithTriggerActive || store.modal) && store.open,
    touchOpen: () => store.openMethod === 'touch',
    positionerElement: () => store.positionerElement,
    referenceElement: () => store.triggerElement,
  });

  const positioning = createAnchorPositioning({
    floatingRootContext: store.floatingRootContext,
    mounted: () => store.mounted,
    keepMounted: () => portalCtx?.keepMounted ?? false,
    anchor: () => anchor ?? store.triggerElement,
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
    disableAnchorTracking: () => disableAnchorTracking || alignItemWithTriggerActive,
    nodeId: () => nodeId ?? undefined,
  });

  const renderedSide = $derived<Side | 'none'>(
    alignItemWithTriggerActive ? 'none' : positioning.side,
  );

  const FIXED_STYLE = { position: 'fixed' as const };

  setSelectPositionerContext({
    get side() {
      return renderedSide;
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
    get alignItemWithTriggerActive() {
      return alignItemWithTriggerActive;
    },
    get isPositioned() {
      return positioning.isPositioned;
    },
    setControlledAlignItemWithTrigger(val: boolean) {
      controlledAlignItemWithTrigger = val;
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

  const componentState = $derived<SelectPositionerState>({
    open: store.open,
    side: renderedSide,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
  });

  const showInternalBackdrop = $derived(store.mounted && store.modal === true);

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      style: {
        ...(alignItemWithTriggerActive ? FIXED_STYLE : positioning.positionerStyles),
        ...(!store.open ? { pointerEvents: 'none' } : undefined),
      },
    },
    restProps,
  ]);
</script>

{#if showInternalBackdrop}
  <InternalBackdrop inert={inertValue(!store.open)} cutout={store.triggerElement} />
{/if}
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
