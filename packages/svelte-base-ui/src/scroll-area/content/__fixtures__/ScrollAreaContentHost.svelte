<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ScrollArea } from '../../index.js';

  let {
    mode = 'wrapper',
    contentHeight = 50,
    children,
  }: {
    mode?: 'wrapper' | 'outside-viewport' | 'resize' | 'no-ref-renderer';
    contentHeight?: number;
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'wrapper'}
  <ScrollArea.Root>
    <ScrollArea.Viewport>
      {@render children?.()}
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{:else if mode === 'outside-viewport'}
  <ScrollArea.Root>
    <ScrollArea.Content />
  </ScrollArea.Root>
{:else if mode === 'resize'}
  <ScrollArea.Root data-testid="root" style="width: 100px; height: 100px;">
    <ScrollArea.Viewport style="width: 100%; height: 100%;">
      <ScrollArea.Content data-testid="content" style="height: {contentHeight}px;" />
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{:else if mode === 'no-ref-renderer'}
  <ScrollArea.Root>
    <ScrollArea.Viewport>
      <ScrollArea.Content data-testid="content">
        {#snippet render(props)}
          <!-- Intentionally omits symbol attachments / ref forwarding while forwarding HTML props -->
          <div data-testid={props['data-testid']} role={props.role}></div>
        {/snippet}
      </ScrollArea.Content>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{/if}
