<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewCard } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'outside-root' | 'outside-positioner' | 'children';
    children?: Snippet;
  }

  let { mode = 'children', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <PreviewCard.Root open>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        {@render children?.()}
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if mode === 'outside-root'}
  <PreviewCard.Popup />
{:else if mode === 'outside-positioner'}
  <PreviewCard.Root open>
    <PreviewCard.Portal>
      <PreviewCard.Popup />
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else}
  <PreviewCard.Root open>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup>Content</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{/if}
