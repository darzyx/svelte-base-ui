<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { InternalBackdrop, useFloatingParentNodeId } from '../../floating/index.js';
  import { inertValue } from '../../utils/inertValue.js';
  import {
    createAnchorPositioning,
    type Side,
  } from '../../internals/createAnchorPositioning.svelte.js';
  import { createAnchoredPopupScrollLock } from '../../utils/popups/createAnchoredPopupScrollLock.svelte.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import { setSelectPositionerContext, useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectPositionerProps, SelectPositionerState } from '../types.js';

  let {
    anchor,
    positionMethod = 'absolute',
    side = 'bottom',
    align = 'center',
    sideOffset = 0,
    alignOffset = 0,
    alignItemWithTrigger: alignItemWithTriggerProp = true,
    collisionBoundary = 'clipping-ancestors',
    collisionPadding = 5,
    collisionAvoidance = {
      fallbackAxisSide: 'none',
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
  const nodeId = useFloatingParentNodeId();

  // A filterable popup holds an input above the list, so it never overlaps the trigger.
  const alignItemWithTrigger = $derived(!store.filterable && alignItemWithTriggerProp);

  const scrollUpArrowRef: { current: HTMLDivElement | null } = { current: null };
  const scrollDownArrowRef: { current: HTMLDivElement | null } = { current: null };

  let controlledAlignItemWithTrigger = $state(untrack(() => alignItemWithTrigger));
  $effect.pre(() => {
    if (!store.mounted && controlledAlignItemWithTrigger !== alignItemWithTrigger) {
      controlledAlignItemWithTrigger = alignItemWithTrigger;
    }
  });

  const alignItemWithTriggerActive = $derived(
    store.mounted && controlledAlignItemWithTrigger && store.openMethod !== 'touch',
  );

  $effect.pre(() => {
    store.alignItemWithTriggerActive = alignItemWithTriggerActive;
  });

  // Re-sync floating/reference elements when a kept-mounted (forceMount) positioner reopens,
  // since `createAnchorPositioning` calls `resetElements()` while `!mounted`.
  $effect.pre(() => {
    if (store.mounted) {
      if (store.triggerElement && !store.floatingRootContext.domReferenceElement) {
        store.floatingRootContext.setDomReferenceElement(store.triggerElement);
      }
      if (store.positionerElement && !store.floatingRootContext.floatingElement) {
        store.floatingRootContext.setFloatingElement(store.positionerElement);
      }
    }
  });

  // Match real-browser `hidden` blur semantics in JSDOM: if focus remains trapped inside
  // a newly-hidden positioner (e.g. `finalFocus={false}`), blur it so it falls back to `body`.
  $effect(() => {
    if (!store.mounted) {
      const posEl = store.positionerElement;
      const active = posEl?.ownerDocument.activeElement;
      if (posEl && active instanceof HTMLElement && posEl.contains(active)) {
        active.blur();
      }
    }
  });

  createAnchoredPopupScrollLock({
    enabled: () => (alignItemWithTriggerActive || store.modal) && store.open,
    touchOpen: () => store.openMethod === 'touch',
    positionerElement: () => store.positionerElement,
    referenceElement: () => store.triggerElement,
  });

  const positioning = createAnchorPositioning({
    floatingRootContext: store.floatingRootContext,
    mounted: () => store.mounted,
    keepMounted: () => true,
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

  $effect.pre(() => {
    store.setPopupSide(positioning.side);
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
    scrollUpArrowRef,
    scrollDownArrowRef,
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
        store.clearPublishedItems();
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
    instant: store.instantType,
  });

  const showInternalBackdrop = $derived(store.mounted && store.modal === true);

  const computedStyles = $derived.by(() => {
    const base = alignItemWithTriggerActive
      ? { ...FIXED_STYLE }
      : {
          ...positioning.positionerStyles,
          ...(!positioning.isPositioned ? { opacity: 0 } : undefined),
        };
    if (!store.open) {
      return { ...base, pointerEvents: 'none' as const };
    }
    return base;
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !store.mounted,
      style: computedStyles,
    },
    getDisabledMountTransitionStyles(store.transitionStatus),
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
  stateAttributesMapping={popupStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={positionerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
