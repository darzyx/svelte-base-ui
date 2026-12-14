<script lang="ts">
  import { FloatingRootStore } from '../../floating/index.js';
  import { serializeStyle } from '../../utils/style.js';
  import { createAnchorPositioning } from '../createAnchorPositioning.svelte.js';

  interface Props {
    side?: 'right' | 'bottom';
    align?: 'start' | 'center';
    lazyFlip?: boolean | 'placement';
  }

  let { side = 'right', align = 'start', lazyFlip = true }: Props = $props();

  let anchorEl = $state.raw<HTMLDivElement | null>(null);
  let floatingEl = $state.raw<HTMLDivElement | null>(null);
  let shrunk = $state(false);
  const height = $derived(shrunk ? 10 : 100);

  const rootContext = new FloatingRootStore({
    open: () => true,
  });

  $effect(() => {
    rootContext.setReferenceElement(anchorEl);
    rootContext.setFloatingElement(floatingEl);
  });

  const positioning = createAnchorPositioning({
    floatingRootContext: rootContext,
    anchor: () => anchorEl,
    mounted: () => true,
    positionMethod: () => 'fixed',
    side: () => side,
    align: () => align,
    sideOffset: () => 0,
    alignOffset: () => 0,
    collisionBoundary: () => 'clipping-ancestors',
    collisionPadding: () => 5,
    sticky: () => false,
    arrowPadding: () => 5,
    disableAnchorTracking: () => false,
    keepMounted: () => false,
    collisionAvoidance: () => ({ fallbackAxisSide: 'none' }),
    lazyFlip: () => lazyFlip,
  });

  const floatingStyle = $derived(
    serializeStyle({ ...positioning.positionerStyles, width: 100, height }),
  );
</script>

<div
  bind:this={anchorEl}
  data-testid="anchor"
  style="position: fixed; right: 200px; bottom: 30px; width: 20px; height: 20px;"
>
  anchor
</div>
<div
  bind:this={floatingEl}
  data-testid="floating"
  data-side={positioning.side}
  data-align={positioning.align}
  style={floatingStyle}
>
  floating
</div>
<button type="button" onclick={() => (shrunk = true)}>Shrink</button>
