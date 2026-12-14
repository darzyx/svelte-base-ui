<script lang="ts">
  import { CompositeList, type CompositeListRefObject } from '../index.js';
  import LabelledItem from './LabelledItem.svelte';

  export interface LabelledItemSpec {
    key: string;
    testId: string;
    label?: string | null | undefined;
    text?: string | undefined;
    useTextRef?: boolean | undefined;
  }

  interface Props {
    elementsRef: CompositeListRefObject<Array<HTMLElement | null>>;
    labelsRef: CompositeListRefObject<Array<string | null>>;
    items: LabelledItemSpec[];
  }

  let { elementsRef, labelsRef, items }: Props = $props();
</script>

<CompositeList {elementsRef} {labelsRef}>
  {#each items as spec (spec.key)}
    <LabelledItem
      testId={spec.testId}
      label={spec.label}
      text={spec.text}
      useTextRef={spec.useTextRef}
    />
  {/each}
</CompositeList>
