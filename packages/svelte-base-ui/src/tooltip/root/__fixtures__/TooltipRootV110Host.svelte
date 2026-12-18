<script lang="ts">
  import { Tooltip } from '../../index.js';
  import type { TooltipRootChangeEventDetails } from '../../types.js';

  interface Props {
    scenario: 'sibling-close-delay' | 'escape-active-trigger' | 'leave-before-open-delay';
    onOpenChange?: (open: boolean, details: TooltipRootChangeEventDetails) => void;
  }

  let { scenario, onOpenChange }: Props = $props();
</script>

{#if scenario === 'sibling-close-delay'}
  <Tooltip.Provider>
    <Tooltip.Root {onOpenChange}>
      <Tooltip.Trigger delay={0} closeDelay={10000}>First</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>First tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
    <Tooltip.Root>
      <Tooltip.Trigger delay={0}>Second</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner>
          <Tooltip.Popup>Second tooltip</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
{:else if scenario === 'escape-active-trigger'}
  <Tooltip.Root defaultOpen {onOpenChange}>
    <Tooltip.Trigger>Trigger</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{:else if scenario === 'leave-before-open-delay'}
  <Tooltip.Root {onOpenChange}>
    <Tooltip.Trigger delay={200}>Trigger</Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup>Content</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
{/if}
