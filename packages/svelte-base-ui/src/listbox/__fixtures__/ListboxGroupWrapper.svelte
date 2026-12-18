<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ListboxPreview as Listbox } from '../index.js';

  let { children }: { children?: Snippet } = $props();
</script>

<Listbox.Root>
  <Listbox.List>
    <Listbox.Group>
      {@render children?.()}
    </Listbox.Group>
  </Listbox.List>
</Listbox.Root>
