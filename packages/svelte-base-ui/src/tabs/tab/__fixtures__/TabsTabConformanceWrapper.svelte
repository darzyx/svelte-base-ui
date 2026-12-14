<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tabs } from '../../index.js';

  let { children }: { children?: Snippet } = $props();
</script>

<Tabs.Root>
  <Tabs.List>
    {@render children?.()}
  </Tabs.List>
</Tabs.Root>
