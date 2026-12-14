<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import ListItem from './ListItem.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
  }

  let { elementsRef }: Props = $props();
</script>

<CompositeList {elementsRef}>
  <ListItem label="a" />
  <ListItem label="b" />
</CompositeList>
