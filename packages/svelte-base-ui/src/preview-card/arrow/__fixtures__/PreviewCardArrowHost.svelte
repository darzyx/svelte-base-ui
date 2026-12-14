<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PreviewCard } from '../../index.js';

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();
</script>

<PreviewCard.Root open>
  <PreviewCard.Portal>
    <PreviewCard.Positioner>
      <PreviewCard.Popup>
        {@render children?.()}
      </PreviewCard.Popup>
    </PreviewCard.Positioner>
  </PreviewCard.Portal>
</PreviewCard.Root>
