<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createCompositeItem } from '../../internals/composite/index.js';
  import { useFloatingTree } from '../../floating/index.js';
  import {
    useNavigationMenuRootContext,
    useNavigationMenuTreeContext,
  } from '../NavigationMenuContext.svelte.js';
  import { isOutsideMenuEvent } from '../utils/isOutsideMenuEvent.js';
  import type { NavigationMenuLinkProps, NavigationMenuLinkState } from '../types.js';

  let {
    active = false,
    closeOnClick = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuLinkProps = $props();

  const root = useNavigationMenuRootContext();
  const nodeId = useNavigationMenuTreeContext();
  const tree = useFloatingTree();

  const compositeItem = createCompositeItem({ optional: true });

  function onclick(event: MouseEvent): void {
    if (closeOnClick) {
      root.setValue(null, createChangeEventDetails(REASONS.linkPress, event));
    }
  }

  function onblur(event: FocusEvent): void {
    if (
      root.positionerElement &&
      root.popupElement &&
      isOutsideMenuEvent(
        {
          currentTarget: event.currentTarget as HTMLElement | null,
          relatedTarget: event.relatedTarget as HTMLElement | null,
        },
        { popupElement: root.popupElement, rootRef: root.rootRef, tree, nodeId },
      )
    ) {
      root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
    }
  }

  const componentState = $derived<NavigationMenuLinkState>({
    active,
  });

  const renderProps = $derived([
    compositeItem.getProps(),
    {
      'aria-current': active ? 'page' : undefined,
      tabindex: undefined,
      onclick,
      onblur,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="a"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
