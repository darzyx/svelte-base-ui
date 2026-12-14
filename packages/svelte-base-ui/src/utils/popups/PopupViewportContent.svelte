<script lang="ts">
  import type { Snippet } from 'svelte';
  import { inertValue } from '../inertValue.js';
  import * as CommonPopupCssVars from '../CommonPopupCssVars.js';
  import type { createPopupViewport } from './createPopupViewport.svelte.js';

  interface Props {
    viewport: ReturnType<typeof createPopupViewport>;
    children?: Snippet | undefined;
  }

  let { viewport, children }: Props = $props();

  const currentAttachment = (node: HTMLDivElement) => {
    viewport.setCurrentContainer(node);
    return () => {
      viewport.setCurrentContainer(null);
    };
  };

  const previousAttachment = (node: HTMLDivElement) => {
    viewport.setPreviousContainer(node);
    return () => {
      viewport.setPreviousContainer(null);
    };
  };

  const previousStyle = $derived.by(() => {
    const dims = viewport.previousContentDimensions;
    if (dims) {
      return `${CommonPopupCssVars.popupWidth}: ${dims.width}px; ${CommonPopupCssVars.popupHeight}: ${dims.height}px; position: absolute;`;
    }
    return 'position: absolute;';
  });
</script>

{#if viewport.transitioning}
  <div
    data-previous=""
    inert={inertValue(true)}
    style={previousStyle}
    data-ending-style={viewport.showStartingStyleAttribute ? undefined : ''}
    {@attach previousAttachment}
  ></div>
{/if}
{#key viewport.currentContentKey}
  <div
    data-current=""
    data-starting-style={viewport.transitioning && viewport.showStartingStyleAttribute
      ? ''
      : undefined}
    {@attach currentAttachment}
  >
    {@render children?.()}
  </div>
{/key}
