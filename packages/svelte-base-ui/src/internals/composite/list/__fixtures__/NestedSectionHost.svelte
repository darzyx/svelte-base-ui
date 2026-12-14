<script lang="ts">
  import {
    CompositeList,
    type CompositeListRefObject,
    type CompositeMetadata,
  } from '../index.js';
  import DeepSection from './DeepSection.svelte';
  import ListItem from './ListItem.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    onMapChange?: ((map: Map<Element, CompositeMetadata<any>>) => void) | undefined;
    initialShown: boolean;
    buttonLabel: string;
  }

  let { elementsRef, onMapChange, initialShown, buttonLabel }: Props = $props();
</script>

<CompositeList {elementsRef} {onMapChange}>
  <ListItem label="first" />
  <DeepSection {initialShown} {buttonLabel} />
  <ListItem label="last" />
</CompositeList>
