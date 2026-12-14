<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { createCompositeListItem } from '../index.js';

  interface Props {
    label?: string | undefined;
    index?: number | undefined;
    guess?: boolean | undefined;
    passLabel?: boolean | undefined;
    onInitialIndex?: ((initialIndex: number) => void) | undefined;
    onIndexEffect?: ((index: number) => void) | undefined;
    onAttachCall?: ((node: HTMLElement | null) => void) | undefined;
    dataInitialIndex?: boolean | undefined;
  }

  let {
    label,
    index,
    guess = false,
    passLabel = false,
    onInitialIndex,
    onIndexEffect,
    onAttachCall,
    dataInitialIndex = false,
  }: Props = $props();

  const item = createCompositeListItem({
    guess: () => guess,
    index: () => index,
    label: () => (passLabel ? label : undefined),
  });

  const initialIndex = item.index;
  untrack(() => onInitialIndex)?.(initialIndex);

  $effect(() => {
    const cb = untrack(() => onIndexEffect);
    if (cb) {
      cb(item.index);
    }
  });

  const combinedAttachment: Attachment<HTMLElement> = (node) => {
    const attachCb = untrack(() => onAttachCall);
    attachCb?.(node);
    const cleanup = item.attachment(node);
    return () => {
      cleanup?.();
      attachCb?.(null);
    };
  };
</script>

<div
  {@attach combinedAttachment}
  data-testid={label}
  data-index={label ? item.index : undefined}
  data-initial-index={dataInitialIndex ? initialIndex : undefined}
>
  {label}
</div>
