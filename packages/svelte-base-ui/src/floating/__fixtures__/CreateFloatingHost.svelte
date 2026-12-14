<script lang="ts">
  import { untrack } from 'svelte';
  import { createFloating, type CreateFloatingReturn, type FloatingRootStore } from '../index.js';

  interface Props {
    rootContext: FloatingRootStore;
    onReady: (value: CreateFloatingReturn) => void;
  }

  let { rootContext, onReady }: Props = $props();

  const floating = createFloating({ rootContext: untrack(() => rootContext) });
  untrack(() => onReady(floating));
</script>
