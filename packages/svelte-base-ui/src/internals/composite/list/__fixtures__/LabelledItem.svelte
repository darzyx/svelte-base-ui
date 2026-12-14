<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { createCompositeListItem, type CompositeListRefObject } from '../index.js';

  interface Props {
    testId: string;
    label?: string | null | undefined;
    text?: string | undefined;
    useTextRef?: boolean | undefined;
  }

  let { testId, label, text, useTextRef = false }: Props = $props();

  const textRef: CompositeListRefObject<HTMLElement | null> = { current: null };

  const item = createCompositeListItem({
    label: () => label,
    textRef: () => (useTextRef ? textRef : undefined),
  });

  const textAttachment: Attachment<HTMLElement> = (node) => {
    textRef.current = node;
    return () => {
      textRef.current = null;
    };
  };
</script>

<div {@attach item.attachment} data-testid={testId}>
  {#if useTextRef}
    <span {@attach textAttachment}>{text}</span>-ignored
  {:else}
    <span>{text}</span>
  {/if}
</div>
