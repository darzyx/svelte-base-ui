<script lang="ts">
  import { untrack } from 'svelte';
  import { createClientPoint, type FloatingRootStore } from '../index.js';

  interface Props {
    store: FloatingRootStore;
    enabled?: boolean;
  }

  let { store, enabled = true }: Props = $props();

  createClientPoint(
    untrack(() => store),
    { enabled: () => enabled },
  );
</script>
