<script lang="ts">
  import type { Snippet } from 'svelte';
  import { FloatingTreeStore, setFloatingTreeContext } from './FloatingTreeContext.svelte.js';

  interface Props {
    externalTree?: FloatingTreeStore | undefined;
    children?: Snippet | undefined;
  }

  let { externalTree, children }: Props = $props();

  const tree = (() => externalTree ?? new FloatingTreeStore())();
  setFloatingTreeContext(tree);
</script>

{@render children?.()}
