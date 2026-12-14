<script lang="ts">
  import { FloatingRootStore } from '../../floating/index.js';
  import {
    createAnchorPositioning,
    type CreateAnchorPositioningOptions,
  } from '../createAnchorPositioning.svelte.js';

  interface Props {
    shift?: ReturnType<NonNullable<CreateAnchorPositioningOptions['shift']>>;
  }

  let { shift }: Props = $props();

  let anchorEl = $state.raw<HTMLDivElement | null>(null);
  let floatingEl = $state.raw<HTMLDivElement | null>(null);

  const rootContext = new FloatingRootStore({
    open: () => true,
  });

  $effect(() => {
    rootContext.setReferenceElement(anchorEl);
    rootContext.setFloatingElement(floatingEl);
  });

  createAnchorPositioning({
    floatingRootContext: rootContext,
    anchor: () => anchorEl,
    mounted: () => true,
    positionMethod: () => 'absolute',
    side: () => 'bottom',
    align: () => 'center',
    sideOffset: () => 0,
    alignOffset: () => 0,
    collisionBoundary: () => 'clipping-ancestors',
    collisionPadding: () => 5,
    sticky: () => false,
    arrowPadding: () => 5,
    disableAnchorTracking: () => false,
    keepMounted: () => false,
    collisionAvoidance: () => ({ fallbackAxisSide: 'none' }),
    shift: () => shift,
  });
</script>

<div bind:this={anchorEl}>anchor</div>
<div bind:this={floatingEl}>floating</div>
