<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewCard } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'outside-positioner';
    children?: Snippet;
  }

  let { mode = 'wrapper', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <PreviewCard.Root open>
    <PreviewCard.Trigger>Trigger</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup>
          {@render children?.()}
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else}
  <PreviewCard.Root open>
    <PreviewCard.Portal>
      <PreviewCard.Viewport />
    </PreviewCard.Portal>
  </PreviewCard.Root>
{/if}
