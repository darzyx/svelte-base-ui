<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ScrollArea } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  let {
    mode = 'wrapper',
    orientation = 'vertical',
    direction = 'ltr',
    overrideAriaHidden = false,
    trackHeight = 16,
    rootProps = {},
    children,
  }: {
    mode?:
      | 'wrapper'
      | 'aria-hidden'
      | 'orientation'
      | 'no-ref-renderer'
      | 'data-scrolling'
      | 'hover-simple'
      | 'hover-overflow'
      | 'track-snap'
      | 'track-no-viewport'
      | 'track-no-thumb'
      | 'track-vertical'
      | 'track-mousedown'
      | 'track-axis'
      | 'track-snap-browser'
      | 'short-track'
      | 'wheel'
      | 'wheel-visible-rtl'
      | 'overflow-attrs';
    orientation?: 'vertical' | 'horizontal';
    direction?: 'ltr' | 'rtl';
    overrideAriaHidden?: boolean;
    trackHeight?: number;
    rootProps?: Record<string, any>;
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'wrapper'}
  <ScrollArea.Root>
    {@render children?.()}
  </ScrollArea.Root>
{:else if mode === 'aria-hidden'}
  <ScrollArea.Root>
    {#if overrideAriaHidden}
      <ScrollArea.Scrollbar keepMounted data-testid="scrollbar" aria-hidden={undefined} />
    {:else}
      <ScrollArea.Scrollbar keepMounted data-testid="scrollbar" />
    {/if}
  </ScrollArea.Root>
{:else if mode === 'orientation'}
  <ScrollArea.Root>
    <ScrollArea.Scrollbar {orientation} keepMounted data-testid="scrollbar" />
  </ScrollArea.Root>
{:else if mode === 'no-ref-renderer'}
  <ScrollArea.Root>
    <ScrollArea.Viewport />
    <ScrollArea.Scrollbar data-testid="scrollbar" keepMounted>
      {#snippet render(props)}
        <!-- Intentionally omits symbol attachments / ref forwarding while forwarding HTML props -->
        <div data-testid={props['data-testid']} aria-hidden={props['aria-hidden']}></div>
      {/snippet}
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'data-scrolling'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical" keepMounted />
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="horizontal" keepMounted />
    <ScrollArea.Corner />
  </ScrollArea.Root>
{:else if mode === 'hover-simple'}
  <ScrollArea.Root data-testid="root">
    <ScrollArea.Viewport data-testid="viewport" />
    <ScrollArea.Scrollbar data-testid="scrollbar" keepMounted />
  </ScrollArea.Root>
{:else if mode === 'hover-overflow'}
  <ScrollArea.Root data-testid="root" style="width: 200px; height: 200px;" {...rootProps}>
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical" keepMounted />
  </ScrollArea.Root>
{:else if mode === 'track-snap'}
  <ScrollArea.Root>
    <ScrollArea.Viewport data-testid="viewport" style="scroll-snap-type: y mandatory;" />
    <ScrollArea.Scrollbar data-testid="scrollbar" keepMounted>
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'track-no-viewport'}
  <ScrollArea.Root>
    <ScrollArea.Scrollbar data-testid="scrollbar" keepMounted>
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'track-no-thumb'}
  <ScrollArea.Root>
    <ScrollArea.Viewport data-testid="viewport" style="scroll-snap-type: y mandatory;" />
    <ScrollArea.Scrollbar data-testid="scrollbar" keepMounted />
  </ScrollArea.Root>
{:else if mode === 'track-vertical'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical" keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'track-mousedown'}
  <ScrollArea.Root>
    <ScrollArea.Viewport data-testid="viewport" />
    <ScrollArea.Scrollbar data-testid="scrollbar" keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'track-axis'}
  <DirectionProvider {direction}>
    <ScrollArea.Root style="width: 200px; height: 200px; direction: {direction};">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div style="width: 1000px; height: 1000px;"></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar {orientation} data-testid="scrollbar" keepMounted>
        <ScrollArea.Thumb data-testid="thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'track-snap-browser'}
  <ScrollArea.Root style="width: 400px; height: 200px;">
    <ScrollArea.Viewport
      data-testid="viewport"
      style="width: 100%; height: 100%; scroll-snap-type: x mandatory;"
    >
      <div style="display: flex;">
        {#each Array.from({ length: 10 }) as _, index (index)}
          <div style="flex-shrink: 0; width: 200px; height: 100px; scroll-snap-align: start;"></div>
        {/each}
      </div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="scrollbar" keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'short-track'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar
      orientation="vertical"
      data-testid="vertical"
      keepMounted
      style="height: {trackHeight}px; bottom: auto; width: 12px;"
    >
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'wheel'}
  <DirectionProvider {direction}>
    <ScrollArea.Root style="width: 200px; height: 200px; direction: {direction};">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div style="width: 1000px; height: 1000px;"></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar {orientation} data-testid="scrollbar" keepMounted />
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'wheel-visible-rtl'}
  <DirectionProvider direction="rtl">
    <ScrollArea.Root style="width: 200px; height: 200px; direction: rtl;">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div style="width: 1000px; height: 200px;"></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="horizontal" data-testid="horizontal">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'overflow-attrs'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="scrollbar-vertical">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="scrollbar-horizontal">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{/if}
