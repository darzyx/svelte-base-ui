<script lang="ts">
  import { untrack } from 'svelte';
  import { createLabelableProvider } from './LabelableContext.svelte.js';
  import type { LabelableProviderProps } from './types.js';

  let { initialControlId, children }: LabelableProviderProps = $props();

  const defaultId = $props.id();
  createLabelableProvider({
    defaultId,
    initialControlId: untrack(() => initialControlId),
  });
</script>

{@render children?.()}
