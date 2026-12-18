<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import {
    useNavigationMenuPositionerContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuPopupProps, NavigationMenuPopupState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuPopupProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const root = useNavigationMenuRootContext();
  const positioning = useNavigationMenuPositionerContext();
  const direction = useDirection();

  let popupElement = $state.raw<HTMLElement | null>(null);

  const popupAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      popupElement = node;
      root.setPopupElement(node);
      positioning.setPopupSizeElement(node);
    });
    return () => {
      untrack(() => {
        if (popupElement === node) {
          popupElement = null;
          root.setPopupElement(null);
          positioning.setPopupSizeElement(null);
        }
      });
    };
  };

  const isPhysicalLeft = $derived.by(() => {
    let left = positioning.side === 'left';
    if (direction.current === 'rtl') {
      left = left || positioning.side === 'inline-end';
    } else {
      left = left || positioning.side === 'inline-start';
    }
    return left;
  });

  const isOriginSide = $derived(positioning.side === 'top' || isPhysicalLeft);

  const componentState = $derived<NavigationMenuPopupState>({
    open: root.open,
    side: positioning.side,
    align: positioning.align,
    anchorHidden: positioning.anchorHidden,
    transitionStatus: root.transitionStatus,
  });

  const renderProps = $derived([
    {
      id,
      tabindex: -1,
      style: isOriginSide
        ? {
            position: 'absolute',
            [positioning.side === 'top' ? 'bottom' : 'top']: '0px',
            [isPhysicalLeft ? 'right' : 'left']: '0px',
          }
        : {},
    },
    getDisabledMountTransitionStyles(root.transitionStatus),
    restProps,
  ]);
</script>

<Render
  defaultTagName="nav"
  {render}
  state={componentState}
  stateAttributesMapping={popupTransitionStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={popupAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
