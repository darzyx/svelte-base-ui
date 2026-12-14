<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupViewportStateMapping } from '../../utils/popupStateMapping.js';
  import { createPopupViewport } from '../../utils/popups/createPopupViewport.svelte.js';
  import PopupViewportContent from '../../utils/popups/PopupViewportContent.svelte';
  import {
    useTooltipPositionerContext,
    useTooltipRootContext,
  } from '../root/TooltipContext.svelte.js';
  import type { TooltipViewportProps, TooltipViewportState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: TooltipViewportProps = $props();

  const store = useTooltipRootContext();
  const positioner = useTooltipPositionerContext();

  const viewport = createPopupViewport({
    store,
    side: () => positioner.side,
  });

  const componentState = $derived<TooltipViewportState>({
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
