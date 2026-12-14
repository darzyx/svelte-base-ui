<script lang="ts">
  import { Portal } from '../../../portal/index.js';
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import ListItem from './ListItem.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    shadowContainer: HTMLElement;
  }

  let { elementsRef, shadowContainer }: Props = $props();
</script>

<CompositeList {elementsRef}>
  <ListItem label="light" />
  <Portal container={shadowContainer}>
    <ListItem label="shadow" />
  </Portal>
</CompositeList>
