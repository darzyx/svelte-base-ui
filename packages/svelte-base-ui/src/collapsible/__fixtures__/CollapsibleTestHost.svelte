<script lang="ts">
  import { Collapsible } from '../index.js';

  export interface CollapsibleTestHostProps {
    defaultOpen?: boolean;
    disabled?: boolean;
    keepMounted?: boolean;
    hiddenUntilFound?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
  }

  let {
    defaultOpen = false,
    disabled = false,
    keepMounted = false,
    hiddenUntilFound = false,
    onOpenChange,
  }: CollapsibleTestHostProps = $props();
</script>

<Collapsible.Root {defaultOpen} {disabled} {onOpenChange} data-testid="root">
  <Collapsible.Trigger data-testid="trigger">Toggle</Collapsible.Trigger>
  <Collapsible.Panel {keepMounted} {hiddenUntilFound} data-testid="panel">
    Collapsible body
  </Collapsible.Panel>
</Collapsible.Root>
