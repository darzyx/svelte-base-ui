<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupTransitionStateMapping } from '../../utils/popupStateMapping.js';
  import { useNavigationMenuRootContext } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuBackdropProps, NavigationMenuBackdropState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuBackdropProps = $props();

  const root = useNavigationMenuRootContext();

  const componentState = $derived<NavigationMenuBackdropState>({
    open: root.open,
    transitionStatus: root.transitionStatus,
  });

  const renderProps = $derived([
    {
      role: 'presentation',
      hidden: !root.mounted,
      inert: !root.open ? true : undefined,
      style: {
        userSelect: 'none',
        WebkitUserSelect: 'none',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupTransitionStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
