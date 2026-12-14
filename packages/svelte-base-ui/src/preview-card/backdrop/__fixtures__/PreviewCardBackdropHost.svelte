<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewCard } from '../../index.js';

  interface Props {
    mode?: 'wrapper' | 'pointer-events';
    children?: Snippet;
  }

  let { mode = 'wrapper', children }: Props = $props();
</script>

{#if mode === 'wrapper'}
  <PreviewCard.Root open>
    {@render children?.()}
  </PreviewCard.Root>
{:else}
  <PreviewCard.Root>
    <PreviewCard.Trigger delay={0} closeDelay={0}>Open</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Backdrop data-testid="backdrop" />
      <PreviewCard.Positioner>
        <PreviewCard.Popup />
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{/if}
