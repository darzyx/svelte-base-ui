<script lang="ts">
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxValueProps } from '../types.js';

  let { children }: ComboboxValueProps = $props();
  const store = useComboboxRootContext();
</script>

{#if children}
  {@render (children as any)(store.value)}
{:else if store.value != null}
  {store.multiple && Array.isArray(store.value)
    ? store.value.map((v) => store.getItemLabel(v)).join(', ')
    : store.getItemLabel(store.value)}
{/if}
