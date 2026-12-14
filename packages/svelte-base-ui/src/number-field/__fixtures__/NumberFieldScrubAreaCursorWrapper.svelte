<script lang="ts">
  import type { Snippet } from 'svelte';
  import { NumberField } from '../index.js';
  import NumberFieldScrubContextProvider from './NumberFieldScrubContextProvider.svelte';

  let { children }: { children?: Snippet } = $props();
</script>

<NumberField.Root>
  <NumberFieldScrubContextProvider>
    {@render children?.()}
  </NumberFieldScrubContextProvider>
</NumberField.Root>
