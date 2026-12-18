<script lang="ts">
  import { flushSync, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { ScrollArea } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  let {
    mode = 'wrapper',
    orientation = 'vertical',
    direction = 'ltr',
    onViewportAttach,
    children,
  }: {
    mode?:
      | 'wrapper'
      | 'focusable'
      | 'unmount-on-scroll'
      | 'outside-root'
      | 'scrolling'
      | 'programmatic-scroll'
      | 'overflow-attrs'
      | 'overscroll'
      | 'subtree-anim-gc'
      | 'subtree-anim-finish'
      | 'subtree-anim-unmount'
      | 'without-waapi'
      | 'content-visibility-hidden';
    orientation?: 'vertical' | 'horizontal';
    direction?: 'ltr' | 'rtl';
    onViewportAttach?: (node: HTMLElement) => void;
    children?: Snippet;
  } = $props();

  let mounted = $state(true);

  const forwardViewportAttach: Attachment<HTMLElement> = (node) => {
    onViewportAttach?.(node);
  };
</script>

{#if mode === 'wrapper'}
  <ScrollArea.Root>
    {@render children?.()}
  </ScrollArea.Root>
{:else if mode === 'focusable'}
  <ScrollArea.Root>
    <ScrollArea.Viewport tabindex={0} data-testid="viewport" />
  </ScrollArea.Root>
{:else if mode === 'unmount-on-scroll'}
  <ScrollArea.Root>
    {#if mounted}
      <ScrollArea.Viewport
        data-testid="viewport"
        onscroll={() => {
          flushSync(() => {
            mounted = false;
          });
        }}
      />
    {/if}
  </ScrollArea.Root>
{:else if mode === 'outside-root'}
  <ScrollArea.Viewport />
{:else if mode === 'scrolling'}
  <ScrollArea.Root data-testid="root" style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{:else if mode === 'programmatic-scroll'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport
      data-testid="viewport"
      style="width: 100%; height: 100%; pointer-events: none;"
    >
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{:else if mode === 'overflow-attrs'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{:else if mode === 'overscroll'}
  <DirectionProvider {direction}>
    <ScrollArea.Root style="width: 200px; height: 200px; direction: {direction};">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <div
          style="width: {orientation === 'horizontal' ? '1000px' : '100%'}; height: {orientation ===
          'vertical'
            ? '1000px'
            : '100%'};"
        ></div>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar {orientation} data-testid="scrollbar" keepMounted>
        <ScrollArea.Thumb data-testid="thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </DirectionProvider>
{:else if mode === 'subtree-anim-gc'}
  <ScrollArea.Root>
    <ScrollArea.Viewport data-testid="viewport" {@attach forwardViewportAttach} />
  </ScrollArea.Root>
{:else if mode === 'subtree-anim-finish'}
  <ScrollArea.Root data-testid="root">
    <ScrollArea.Viewport {@attach forwardViewportAttach} />
    <ScrollArea.Scrollbar orientation="horizontal" keepMounted>
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
  </ScrollArea.Root>
{:else if mode === 'subtree-anim-unmount'}
  <button type="button" onclick={() => (mounted = false)}>unmount</button>
  <ScrollArea.Root>
    {#if mounted}
      <ScrollArea.Viewport data-testid="viewport" {@attach forwardViewportAttach} />
    {/if}
  </ScrollArea.Root>
{:else if mode === 'without-waapi'}
  <ScrollArea.Root>
    <ScrollArea.Viewport data-testid="viewport" {@attach forwardViewportAttach} />
  </ScrollArea.Root>
{:else if mode === 'content-visibility-hidden'}
  <div data-testid="container" style="content-visibility: hidden;">
    <ScrollArea.Root style="width: 200px; height: 200px;">
      <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
        <ScrollArea.Content>
          <div style="height: 1000px;"></div>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar data-testid="scrollbar" style="width: 10px;">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  </div>
{/if}
