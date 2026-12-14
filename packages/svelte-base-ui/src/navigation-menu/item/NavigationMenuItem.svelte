<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    setNavigationMenuItemContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuItemProps } from '../types.js';

  let {
    value: valueProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuItemProps = $props();

  const generatedId = $props.id();
  const root = useNavigationMenuRootContext();

  const itemValue = $derived(valueProp !== undefined ? valueProp : generatedId);
  const open = $derived(root.value != null && root.value === itemValue);

  setNavigationMenuItemContext({
    get value() {
      return itemValue;
    },
    get open() {
      return open;
    },
    get contentId() {
      return `${generatedId}-content`;
    },
  });

  const componentState: Record<string, never> = {};
  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="li"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
