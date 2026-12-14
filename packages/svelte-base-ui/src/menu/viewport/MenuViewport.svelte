<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupViewportStateMapping } from '../../utils/popupStateMapping.js';
  import { createPopupViewport } from '../../utils/popups/createPopupViewport.svelte.js';
  import PopupViewportContent from '../../utils/popups/PopupViewportContent.svelte';
  import {
    useMenuPositionerContext,
    useMenuRootContext,
  } from '../MenuContext.svelte.js';
  import type { MenuViewportProps, MenuViewportState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: MenuViewportProps = $props();

  const store = useMenuRootContext();
  const positioner = useMenuPositionerContext();

  const viewport = createPopupViewport({
    store,
    side: () => positioner.side,
  });

  const componentState = $derived<MenuViewportState>({
    activationDirection: viewport.activationDirection,
    transitioning: viewport.transitioning,
    instant: store.instantType,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupViewportStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  <PopupViewportContent {viewport} {children} />
</Render>
