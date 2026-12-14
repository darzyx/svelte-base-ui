<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import HideableItem from './HideableItem.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    onRegisterHide: (hide: () => void) => void;
  }

  let { elementsRef, onRegisterHide }: Props = $props();

  let labels = $state(['a', 'b']);
</script>

<button type="button" onclick={() => (labels = ['c', 'd'])}>Replace</button>
<CompositeList {elementsRef}>
  {#each labels as label (label)}
    <HideableItem {label} {onRegisterHide} />
  {/each}
</CompositeList>
