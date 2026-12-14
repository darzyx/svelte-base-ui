<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Drawer } from '../../index.js';

  let { children }: { children?: Snippet } = $props();
</script>

<Drawer.Root open>
  <Drawer.Portal>
    {@render children?.()}
  </Drawer.Portal>
</Drawer.Root>
