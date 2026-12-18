<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ScrollArea } from '../../index.js';

  let {
    mode = 'wrapper',
    contentHeight = 50,
    contentClass,
    contentStyle,
    renderAsSection = false,
    injectOptInStyle = false,
    children,
  }: {
    mode?:
      | 'wrapper'
      | 'outside-viewport'
      | 'resize'
      | 'no-ref-renderer'
      | 'webkit-reset';
    contentHeight?: number;
    contentClass?: string;
    contentStyle?: string | Record<string, string | number | undefined>;
    renderAsSection?: boolean;
    injectOptInStyle?: boolean;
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
{:else if mode === 'webkit-reset'}
  {#if injectOptInStyle}
    {@html '<style>.opt-in{--scroll-area-overflow-y-start:inherit}</style>'}
  {/if}
  <ScrollArea.Root style="width: 100px; height: 100px;">
    <ScrollArea.Viewport data-testid="viewport" style="width: 100%; height: 100%;">
      <div data-testid="sibling"></div>
      {#if renderAsSection}
        <ScrollArea.Content class={contentClass} style={contentStyle}>
          {#snippet render(props)}
            <section {...props}>
              <div data-testid="descendant" style="height: 1000px;"></div>
            </section>
          {/snippet}
        </ScrollArea.Content>
      {:else}
        <ScrollArea.Content data-testid="content" class={contentClass} style={contentStyle}>
          <div data-testid="descendant" style="height: 1000px;"></div>
        </ScrollArea.Content>
      {/if}
    </ScrollArea.Viewport>
  </ScrollArea.Root>
{/if}
