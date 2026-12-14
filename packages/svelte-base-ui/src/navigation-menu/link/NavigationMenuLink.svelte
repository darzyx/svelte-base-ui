<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useNavigationMenuRootContext } from '../NavigationMenuContext.svelte.js';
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

  function onclick(event: MouseEvent): void {
    if (closeOnClick && root.open) {
      root.setValue(null, REASONS.linkPress, event);
    }
  }

  const componentState = $derived<NavigationMenuLinkState>({
    active,
  });

  const renderProps = $derived([
    {
      'aria-current': active ? 'page' : undefined,
      onclick,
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
