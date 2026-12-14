<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { ScrollArea } from '../../index.js';
  import ForceOverflowHelper from './ForceOverflowHelper.svelte';

  let {
    mode = 'wrapper',
    overrideAriaHidden = false,
    children,
  }: {
    mode?: 'wrapper' | 'aria-hidden' | 'browser-size';
    overrideAriaHidden?: boolean;
    children?: Snippet;
  } = $props();

  const mockViewportMetrics: Attachment<HTMLElement> = (viewport) => {
    const metrics = {
      clientHeight: 100,
      scrollHeight: 1000,
      clientWidth: 100,
      scrollWidth: 1000,
    };

    for (const [key, value] of Object.entries(metrics)) {
      const descriptor = Object.getOwnPropertyDescriptor(viewport, key);
      if (!descriptor || descriptor.configurable) {
        Object.defineProperty(viewport, key, { value, configurable: true });
      }
    }

    // Trigger initial synchronous layout computation so Corner is mounted immediately
    // for synchronous conformance assertions.
    viewport.dispatchEvent(new Event('scroll'));
  };
</script>

{#if mode === 'wrapper'}
  <ScrollArea.Root>
    <ForceOverflowHelper />
    <ScrollArea.Viewport style="width: 100px; height: 100px;" {@attach mockViewportMetrics}>
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" keepMounted style="width: 10px;">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    <ScrollArea.Scrollbar orientation="horizontal" keepMounted style="height: 10px;">
      <ScrollArea.Thumb />
    </ScrollArea.Scrollbar>
    {@render children?.()}
  </ScrollArea.Root>
{:else if mode === 'aria-hidden'}
  <ScrollArea.Root>
    <ScrollArea.Viewport style="width: 100px; height: 100px;" {@attach mockViewportMetrics}>
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" keepMounted style="width: 10px;" />
    <ScrollArea.Scrollbar orientation="horizontal" keepMounted style="height: 10px;" />
    {#if overrideAriaHidden}
      <ScrollArea.Corner data-testid="corner" aria-hidden={undefined} />
    {:else}
      <ScrollArea.Corner data-testid="corner" />
    {/if}
  </ScrollArea.Root>
{:else if mode === 'browser-size'}
  <ScrollArea.Root style="width: 200px; height: 200px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div style="width: 1000px; height: 1000px;"></div>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical" style="width: 10px;" />
    <ScrollArea.Scrollbar orientation="horizontal" style="height: 10px;" />
    <ScrollArea.Corner data-testid="corner" />
  </ScrollArea.Root>
{/if}
