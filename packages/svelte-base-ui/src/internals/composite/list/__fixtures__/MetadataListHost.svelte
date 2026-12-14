<script lang="ts">
  import {
    CompositeList,
    type CompositeListRefObject,
    type CompositeMetadata,
  } from '../index.js';
  import MetadataItem from './MetadataItem.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    onMapChange?: ((map: Map<Element, CompositeMetadata<{ kind: string }>>) => void) | undefined;
  }

  let { elementsRef, onMapChange }: Props = $props();
</script>

<CompositeList {elementsRef} {onMapChange}>
  <MetadataItem testId="first" kind="alpha" />
  <MetadataItem testId="second" kind="beta" />
</CompositeList>
