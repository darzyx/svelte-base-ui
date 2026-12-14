<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useSelectRootContext } from '../SelectContext.svelte.js';
  import type { SelectStore } from '../store/SelectStore.svelte.js';

  let {
    onStore,
    invokeSetOpen = false,
  }: {
    onStore?: ((store: SelectStore) => void) | undefined;
    invokeSetOpen?: boolean;
  } = $props();

  const store = useSelectRootContext();
  $effect.pre(() => {
    onStore?.(store);
  });

  let invoked = false;
  const probeAttachment: Attachment<HTMLElement> = (node) => {
    if (node && invokeSetOpen && !invoked) {
      invoked = true;
      store.setOpen(true, createChangeEventDetails(REASONS.none));
    }
  };
</script>

<div {@attach probeAttachment}></div>
