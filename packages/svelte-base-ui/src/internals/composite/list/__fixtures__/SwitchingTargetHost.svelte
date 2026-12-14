<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import SwitchingTargetInner from './SwitchingTargetInner.svelte';

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
  }

  let { elementsRef }: Props = $props();
</script>

<CompositeList {elementsRef}>
  <SwitchingTargetInner />
</CompositeList>
