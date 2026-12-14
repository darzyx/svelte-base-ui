<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Tabs } from '../../index.js';

  let { children }: { children?: Snippet } = $props();
</script>

<Tabs.Root defaultValue={1}>
  <Tabs.List>
    <Tabs.Tab value={1} />
    {@render children?.()}
  </Tabs.List>
</Tabs.Root>
