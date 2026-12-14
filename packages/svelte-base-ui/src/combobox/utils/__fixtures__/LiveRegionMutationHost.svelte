<script lang="ts">
  import { createInitialLiveRegionTextMutation } from '../createInitialLiveRegionTextMutation.svelte.js';

  interface Props {
    scenario: 'unattached' | 'appear' | 'skip-empty' | 'reset';
    present?: boolean;
    nodes?: Text[];
  }

  let { scenario, present = true, nodes = [] }: Props = $props();

  const attachment = createInitialLiveRegionTextMutation(() => present);

  function appendNodesAttachment(node: HTMLDivElement): void {
    node.append(...nodes);
  }
</script>

{#if scenario === 'unattached'}
  <div data-testid="status">Status</div>
{:else if scenario === 'appear'}
  {#if present}
    <div {@attach attachment} data-testid="status">Ready</div>
  {/if}
{:else if scenario === 'skip-empty'}
  <div {@attach appendNodesAttachment} {@attach attachment} data-testid="status"></div>
{:else if scenario === 'reset'}
  <div {@attach attachment} data-testid="status">Status</div>
{/if}
