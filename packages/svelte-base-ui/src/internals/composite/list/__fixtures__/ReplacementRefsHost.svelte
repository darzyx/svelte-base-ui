<script lang="ts">
  import {
    CompositeList,
    type CompositeListRefObject,
    type CompositeMetadata,
  } from '../index.js';
  import ListItem from './ListItem.svelte';

  interface Props {
    firstElementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    secondElementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    firstLabelsRef: CompositeListRefObject<Array<string | null>>;
    secondLabelsRef: CompositeListRefObject<Array<string | null>>;
    onMapChange?: ((map: Map<Element, CompositeMetadata<any>>) => void) | undefined;
  }

  let {
    firstElementsRef,
    secondElementsRef,
    firstLabelsRef,
    secondLabelsRef,
    onMapChange,
  }: Props = $props();

  let useSecondRef = $state(false);
</script>

<CompositeList
  elementsRef={useSecondRef ? secondElementsRef : firstElementsRef}
  labelsRef={useSecondRef ? secondLabelsRef : firstLabelsRef}
  {onMapChange}
>
  <button type="button" onclick={() => (useSecondRef = true)}>Replace ref</button>
  <ListItem label="item" passLabel />
</CompositeList>
