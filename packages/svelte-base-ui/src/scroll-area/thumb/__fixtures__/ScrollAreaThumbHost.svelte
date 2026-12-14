<script lang="ts">
  import { flushSync, type Snippet } from 'svelte';
  import { ScrollArea } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  let {
    mode = 'wrapper',
    direction = 'ltr',
    children,
  }: {
    mode?:
      | 'wrapper'
      | 'outside-scrollbar'
      | 'no-viewport'
      | 'unmount-scrollbar-on-move'
      | 'unmount-viewport-on-up'
      | 'horizontal-drag'
      | 'vertical-cancel'
      | 'missed-release'
      | 'horizontal-cancel'
      | 'snap'
      | 'data-scrolling';
    direction?: 'ltr' | 'rtl';
    children?: Snippet;
  } = $props();

  let mounted = $state(true);
</script>

{#if mode === 'wrapper'}
  <ScrollArea.Root>
    <ScrollArea.Scrollbar keepMounted>
      {@render children?.()}
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'outside-scrollbar'}
  <ScrollArea.Root>
    <ScrollArea.Thumb />
  </ScrollArea.Root>
{:else if mode === 'no-viewport'}
  <ScrollArea.Root>
    <ScrollArea.Scrollbar keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'unmount-scrollbar-on-move'}
  <ScrollArea.Root>
    <ScrollArea.Viewport data-testid="viewport" />
    {#if mounted}
      <ScrollArea.Scrollbar keepMounted data-testid="scrollbar">
        <ScrollArea.Thumb
          data-testid="thumb"
          onpointermove={() => {
            flushSync(() => {
              mounted = false;
            });
          }}
        />
      </ScrollArea.Scrollbar>
    {/if}
  </ScrollArea.Root>
{:else if mode === 'unmount-viewport-on-up'}
  <ScrollArea.Root>
    {#if mounted}
      <ScrollArea.Viewport data-testid="viewport" style="scroll-snap-type: y mandatory;" />
    {/if}
    <ScrollArea.Scrollbar keepMounted>
      <ScrollArea.Thumb
        data-testid="thumb"
        onpointerup={() => {
          flushSync(() => {
            mounted = false;
          });
        }}
      />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'horizontal-drag'}
  <DirectionProvider {direction}>
    <ScrollArea.Root style="width: 200px; height: 200px; direction: {direction};">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div style="width: 1000px; height: 200px;"></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar
        orientation="horizontal"
        data-testid="scrollbar"
        keepMounted
        style="display: flex; width: 200px; height: 10px;"
      >
        <ScrollArea.Thumb data-testid="thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'vertical-cancel'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 200px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" data-testid="scrollbar" keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'missed-release'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport
      data-testid="viewport"
      style="width: 100%; height: 100%; scroll-snap-type: y mandatory;"
    >
      <div style="width: 200px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" keepMounted style="width: 10px; height: 200px;">
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'horizontal-cancel'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 200px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="horizontal" data-testid="scrollbar" keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'snap'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport
      data-testid="viewport"
      style="width: 100%; height: 100%; scroll-snap-type: y mandatory;"
    >
      <div style="width: 200px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" keepMounted>
      <ScrollArea.Thumb data-testid="thumb" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'data-scrolling'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" keepMounted>
      <ScrollArea.Thumb data-testid="vertical" />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" keepMounted>
      <ScrollArea.Thumb data-testid="horizontal" />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{/if}
