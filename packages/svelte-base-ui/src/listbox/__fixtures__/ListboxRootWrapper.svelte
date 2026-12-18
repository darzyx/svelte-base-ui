<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Listbox } from '../index.js';

  let { children }: { children?: Snippet } = $props();
</script>

<Listbox.Root>
  {@render children?.()}
</Listbox.Root>
