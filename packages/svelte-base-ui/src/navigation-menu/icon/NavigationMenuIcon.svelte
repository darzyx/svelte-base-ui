<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { useNavigationMenuItemContext } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuIconProps, NavigationMenuIconState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuIconProps = $props();

  const item = useNavigationMenuItemContext();

  const componentState = $derived<NavigationMenuIconState>({
    open: item.open,
  });

  const renderProps = $derived([
    {
      'aria-hidden': 'true' as const,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  stateAttributesMapping={pressableTriggerOpenStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {#if children}
    {@render children()}
  {:else}
    ▼
  {/if}
</Render>
