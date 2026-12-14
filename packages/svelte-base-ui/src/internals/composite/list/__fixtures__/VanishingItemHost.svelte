<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import ListItem from './ListItem.svelte';
  import VanishingItem from './VanishingItem.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
  }

  let { elementsRef }: Props = $props();
</script>

<CompositeList {elementsRef}>
  <VanishingItem />
  <ListItem label="tail" />
</CompositeList>
