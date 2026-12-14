<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupViewportStateMapping } from '../../utils/popupStateMapping.js';
  import { createPopupViewport } from '../../utils/popups/createPopupViewport.svelte.js';
  import PopupViewportContent from '../../utils/popups/PopupViewportContent.svelte';
  import { usePopoverRootContext } from '../root/PopoverRootContext.svelte.js';
  import { usePopoverPositionerContext } from '../positioner/PopoverPositionerContext.svelte.js';
  import type { PopoverViewportProps, PopoverViewportState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: PopoverViewportProps = $props();

  const store = usePopoverRootContext();
  const positioner = usePopoverPositionerContext();

  const viewport = createPopupViewport({
    store,
    side: () => positioner.side,
  });

  const componentState = $derived<PopoverViewportState>({
    activationDirection: viewport.activationDirection,
    transitioning: viewport.transitioning,
    instant: store.instantType,
  });

  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={popupViewportStateMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  <PopupViewportContent {viewport} {children} />
</Render>
