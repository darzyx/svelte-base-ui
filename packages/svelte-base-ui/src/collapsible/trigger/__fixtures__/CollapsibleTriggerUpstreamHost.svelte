<script lang="ts">
  import { Collapsible } from '../../index.js';

  interface Props {
    scenario:
      | 'disabled'
      | 'root-disabled-trigger-false'
      | 'trigger-disabled-only'
      | 'disabled-non-native'
      | 'custom-id';
    onOpenChange?: (open: boolean) => void;
  }

  let { scenario, onOpenChange }: Props = $props();
</script>

{#if scenario === 'disabled'}
  <Collapsible.Root disabled>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
  </Collapsible.Root>
{:else if scenario === 'root-disabled-trigger-false'}
  <Collapsible.Root disabled {onOpenChange}>
    <Collapsible.Trigger disabled={false}>Trigger</Collapsible.Trigger>
  </Collapsible.Root>
{:else if scenario === 'trigger-disabled-only'}
  <Collapsible.Root>
    <Collapsible.Trigger disabled>Trigger</Collapsible.Trigger>
  </Collapsible.Root>
{:else if scenario === 'disabled-non-native'}
  <Collapsible.Root disabled>
    <Collapsible.Trigger nativeButton={false}>
      {#snippet render(props)}
        <span {...props}>Trigger</span>
      {/snippet}
    </Collapsible.Trigger>
  </Collapsible.Root>
{:else if scenario === 'custom-id'}
  <Collapsible.Root>
    <Collapsible.Trigger id="custom-trigger-id">Trigger</Collapsible.Trigger>
  </Collapsible.Root>
{/if}
