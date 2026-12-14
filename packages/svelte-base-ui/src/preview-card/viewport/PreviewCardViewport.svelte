<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import { popupViewportStateMapping } from '../../utils/popupStateMapping.js';
  import { createPopupViewport } from '../../utils/popups/createPopupViewport.svelte.js';
  import PopupViewportContent from '../../utils/popups/PopupViewportContent.svelte';
  import {
    usePreviewCardPositionerContext,
    usePreviewCardRootContext,
  } from '../root/PreviewCardContext.svelte.js';
  import type { PreviewCardViewportProps, PreviewCardViewportState } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: PreviewCardViewportProps = $props();

  const store = usePreviewCardRootContext();
  const positioner = usePreviewCardPositionerContext();

  const viewport = createPopupViewport({
    store,
    side: () => positioner.side,
  });

  const componentState = $derived<PreviewCardViewportState>({
    activationDirection: viewport.activationDirection,
    transitioning: viewport.transitioning,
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
