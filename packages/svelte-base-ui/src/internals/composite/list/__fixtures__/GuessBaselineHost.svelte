<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import ListItem from './ListItem.svelte';

  interface Props {
    baselineElementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
  }

  let { baselineElementsRef, elementsRef }: Props = $props();
</script>

<CompositeList elementsRef={baselineElementsRef}>
  <ListItem label="baseline automatic" guess dataInitialIndex />
</CompositeList>
<CompositeList {elementsRef}>
  <ListItem label="explicit" index={1} guess dataInitialIndex />
  <ListItem label="automatic" guess dataInitialIndex />
</CompositeList>
