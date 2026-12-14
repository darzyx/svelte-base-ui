<script lang="ts">
  import { FloatingPortal } from '../../floating/index.js';
  import {
    setNavigationMenuPortalContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuPortalProps } from '../types.js';

  let {
    container,
    keepMounted = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuPortalProps = $props();

  const root = useNavigationMenuRootContext();

  setNavigationMenuPortalContext({
    get keepMounted() {
      return keepMounted;
    },
  });

  const shouldRender = $derived(root.mounted || keepMounted);
</script>

{#if shouldRender}
  <FloatingPortal
    {container}
    class={classProp}
    style={styleProp}
    {render}
    bind:ref
    {...restProps}
  >
    {@render children?.()}
  </FloatingPortal>
{/if}
