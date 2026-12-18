<script lang="ts">
  import { PreviewCard } from '../../index.js';
  import type { PreviewCardRootChangeEventDetails } from '../../types.js';

  interface Props {
    scenario: 'escape-active-trigger' | 'leave-before-open-delay';
    onOpenChange?: (open: boolean, details: PreviewCardRootChangeEventDetails) => void;
  }

  let { scenario, onOpenChange }: Props = $props();
</script>

{#if scenario === 'escape-active-trigger'}
  <PreviewCard.Root defaultOpen {onOpenChange}>
    <PreviewCard.Trigger href="https://example.com">Trigger</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup>Content</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{:else if scenario === 'leave-before-open-delay'}
  <PreviewCard.Root {onOpenChange}>
    <PreviewCard.Trigger href="https://example.com" delay={200}>Trigger</PreviewCard.Trigger>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup>Content</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
{/if}
