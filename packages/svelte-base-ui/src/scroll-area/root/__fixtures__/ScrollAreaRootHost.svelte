<script lang="ts">
  import { ScrollArea } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';
  import type { OverflowEdgeThreshold } from '../../types.js';
  import ScrollAreaContextProbe from './ScrollAreaContextProbe.svelte';

  let {
    mode = 'data-scrolling',
    contentSize = 1000,
    direction = 'ltr',
    overflowEdgeThreshold,
    onProbeCommit,
  }: {
    mode?:
      | 'data-scrolling'
      | 'hidden-to-visible'
      | 'mount-compute'
      | 'mount-compute-keep-mounted'
      | 'corner-growth'
      | 'corner-shrink'
      | 'thumb-size'
      | 'overlay-no-padding'
      | 'scrollbar-padding'
      | 'scrollbar-margin'
      | 'thumb-margin'
      | 'direction-change'
      | 'late-content'
      | 'overflow-attrs'
      | 'overflow-threshold'
      | 'no-overflow'
      | 'rtl'
      | 'context-stability';
    contentSize?: number;
    direction?: 'ltr' | 'rtl';
    overflowEdgeThreshold?: OverflowEdgeThreshold;
    onProbeCommit?: () => void;
  } = $props();

  const VIEWPORT_SIZE = 200;
  const SCROLLABLE_CONTENT_SIZE = 1000;
  const SCROLLBAR_WIDTH = 10;
  const SCROLLBAR_HEIGHT = 10;

  let visible = $state(false);
  let shrinkSize = $state(SCROLLABLE_CONTENT_SIZE);
  let showLateContent = $state(false);
</script>

{#if mode === 'data-scrolling'}
  <ScrollArea.Root data-testid="root" style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{:else if mode === 'hidden-to-visible'}
  <button type="button" onclick={() => (visible = true)}>show</button>
  <div style="display: {visible ? 'block' : 'none'};">
    <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div
          style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"
        ></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" style="display: flex;">
        <ScrollArea.Thumb data-testid="vertical-thumb" style="padding-block: 8px;" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </div>
{:else if mode === 'mount-compute'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical-scrollbar">
      <ScrollArea.Thumb data-testid="vertical-thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'mount-compute-keep-mounted'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical-scrollbar" keepMounted>
      <ScrollArea.Thumb data-testid="vertical-thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'corner-growth'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {contentSize}px; height: {contentSize}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar
      orientation="vertical"
      data-testid="scrollbar-vertical"
      style="width: 11px;"
    >
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar
      orientation="horizontal"
      data-testid="scrollbar-horizontal"
      style="height: 13px;"
    >
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Corner data-testid="corner" />
  </ScrollArea.Root>
{:else if mode === 'corner-shrink'}
  <button type="button" onclick={() => (shrinkSize = VIEWPORT_SIZE / 2)}>shrink</button>
  <ScrollArea.Root data-testid="root" style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {shrinkSize}px; height: {shrinkSize}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar
      orientation="vertical"
      keepMounted
      style="width: {SCROLLBAR_WIDTH}px;"
    >
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar
      orientation="horizontal"
      keepMounted
      style="height: {SCROLLBAR_HEIGHT}px;"
    >
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Corner data-testid="corner" />
  </ScrollArea.Root>
{:else if mode === 'thumb-size'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical-scrollbar">
      <ScrollArea.Thumb data-testid="vertical-thumb" />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="horizontal-scrollbar">
      <ScrollArea.Thumb data-testid="horizontal-thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'overlay-no-padding'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar
      orientation="vertical"
      style="width: {SCROLLBAR_WIDTH}px; height: 100%;"
    />
    <ScrollArea.Scrollbar
      orientation="horizontal"
      style="height: {SCROLLBAR_HEIGHT}px; width: 100%;"
    />
  </ScrollArea.Root>
{:else if mode === 'scrollbar-padding'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar
      orientation="vertical"
      data-testid="vertical-scrollbar"
      style="padding-block: 8px;"
    >
      <ScrollArea.Thumb data-testid="vertical-thumb" />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar
      orientation="horizontal"
      data-testid="horizontal-scrollbar"
      style="padding-inline: 8px;"
    >
      <ScrollArea.Thumb data-testid="horizontal-thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'scrollbar-margin'}
  <ScrollArea.Root style="width: 390px; height: 390px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar
      orientation="vertical"
      data-testid="vertical-scrollbar"
      style="margin-block: 11px;"
    >
      <ScrollArea.Thumb data-testid="vertical-thumb" />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar
      orientation="horizontal"
      data-testid="horizontal-scrollbar"
      style="margin-inline: 11px;"
    >
      <ScrollArea.Thumb data-testid="horizontal-thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'thumb-margin'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="vertical-scrollbar">
      <ScrollArea.Thumb data-testid="vertical-thumb" style="margin-block: 8px;" />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="horizontal-scrollbar">
      <ScrollArea.Thumb data-testid="horizontal-thumb" style="margin-inline: 8px;" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'direction-change'}
  <DirectionProvider {direction}>
    <ScrollArea.Root
      data-testid="root"
      style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px; direction: {direction};"
    >
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {VIEWPORT_SIZE}px;"></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="horizontal">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'late-content'}
  <ScrollArea.Root data-testid="root" style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      {#if showLateContent}
        <ScrollArea.Content>
          <div
            style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"
          ></div>
        </ScrollArea.Content>
      {/if}
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <button type="button" onclick={() => (showLateContent = true)}>show</button>
  </ScrollArea.Root>
{:else if mode === 'overflow-attrs'}
  <ScrollArea.Root data-testid="root" style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <ScrollArea.Content data-testid="content">
        <div
          style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"
        ></div>
      </ScrollArea.Content>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="scrollbar-vertical">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="scrollbar-horizontal">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'overflow-threshold'}
  <ScrollArea.Root
    data-testid="root"
    {overflowEdgeThreshold}
    style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;"
  >
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <ScrollArea.Content data-testid="content">
        <div
          style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"
        ></div>
      </ScrollArea.Content>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="scrollbar-vertical">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="scrollbar-horizontal">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'no-overflow'}
  <ScrollArea.Root data-testid="root" style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <ScrollArea.Content data-testid="content">
        <div style="width: {VIEWPORT_SIZE / 2}px; height: {VIEWPORT_SIZE / 2}px;"></div>
      </ScrollArea.Content>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" keepMounted data-testid="scrollbar-vertical">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" keepMounted data-testid="scrollbar-horizontal">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'rtl'}
  <DirectionProvider direction="rtl">
    <ScrollArea.Root
      data-testid="root"
      style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px; direction: rtl;"
    >
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: 200px;"></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="horizontal" data-testid="scrollbar-horizontal">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'context-stability'}
  <ScrollArea.Root style="width: {VIEWPORT_SIZE}px; height: {VIEWPORT_SIZE}px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: {SCROLLABLE_CONTENT_SIZE}px; height: {SCROLLABLE_CONTENT_SIZE}px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" style="width: 10px;">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" style="height: 10px;">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Corner data-testid="corner" />
    {#if onProbeCommit}
      <ScrollAreaContextProbe onCommit={onProbeCommit} />
    {/if}
  </ScrollArea.Root>
{/if}
