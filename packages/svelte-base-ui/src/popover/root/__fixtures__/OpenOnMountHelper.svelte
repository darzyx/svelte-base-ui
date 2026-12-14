<script lang="ts">
  import type { PopoverHandle } from '../../index.js';

  let { handle, triggerId }: { handle: PopoverHandle<any>; triggerId: string } = $props();

  $effect(() => {
    handle.open(triggerId);
  });
</script>
