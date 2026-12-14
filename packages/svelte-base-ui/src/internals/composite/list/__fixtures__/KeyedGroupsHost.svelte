<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import ListItem from './ListItem.svelte';

  interface Props {
    elementsRef?: CompositeListRefObject<Array<HTMLElement | null>> | undefined;
    labelsRef?: CompositeListRefObject<Array<string | null>> | undefined;
    showReorderButton?: boolean | undefined;
  }

  let {
    elementsRef = { current: [] },
    labelsRef = { current: [] },
    showReorderButton = true,
  }: Props = $props();

  let reordered = $state(false);
  const groups = $derived(reordered ? ['b', 'a'] : ['a', 'b']);
</script>

<CompositeList {elementsRef} {labelsRef}>
  {#if showReorderButton}
    <button type="button" onclick={() => (reordered = true)}>Reorder</button>
  {/if}
  <div data-testid="list">
    {#each groups as group (group)}
      <section data-testid={`group-${group}`}>
        <ListItem label={group} />
      </section>
    {/each}
  </div>
</CompositeList>
