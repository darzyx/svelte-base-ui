<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Accordion } from '../index.js';

  let { children }: { children?: Snippet } = $props();
</script>

<Accordion.Root>
  <Accordion.Item>
    {@render children?.()}
  </Accordion.Item>
</Accordion.Root>
