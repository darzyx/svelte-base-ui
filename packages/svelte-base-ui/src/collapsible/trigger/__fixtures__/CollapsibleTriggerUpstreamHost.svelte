<script lang="ts">
  import { Collapsible } from '../../index.js';

  interface Props {
    scenario: 'disabled' | 'disabled-non-native' | 'custom-id';
  }

  let { scenario }: Props = $props();
</script>

{#if scenario === 'disabled'}
  <Collapsible.Root disabled>
    <Collapsible.Trigger>Trigger</Collapsible.Trigger>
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
