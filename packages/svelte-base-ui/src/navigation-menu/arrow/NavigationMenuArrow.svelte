<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { popupStateMapping } from '../../utils/popupStateMapping.js';
  import { getDisabledMountTransitionStyles } from '../../utils/popups/popupHelpers.js';
  import {
    useNavigationMenuPositionerContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuArrowProps, NavigationMenuArrowState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuArrowProps = $props();

  const root = useNavigationMenuRootContext();
  const positioner = useNavigationMenuPositionerContext();

  const arrowAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      positioner.setArrowElement(node);
    });
    return () => {
      untrack(() => {
        positioner.setArrowElement(null);
      });
    };
  };

  const componentState = $derived<NavigationMenuArrowState>({
    open: root.open,
    side: positioner.side,
    align: positioner.align,
    uncentered: positioner.arrowUncentered,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
      style: positioner.arrowStyles,
    },
    getDisabledMountTransitionStyles(root.transitionStatus),
    restProps,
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
  attachment={arrowAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
