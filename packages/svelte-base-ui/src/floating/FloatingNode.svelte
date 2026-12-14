<script lang="ts">
  import type { Snippet } from 'svelte';
  import {
    setFloatingNodeContext,
    useFloatingParentNodeId,
  } from './FloatingTreeContext.svelte.js';

  interface Props {
    id: string | undefined;
    children?: Snippet | undefined;
  }

  let { id, children }: Props = $props();

  const parentId = useFloatingParentNodeId();

  setFloatingNodeContext({
    get id() {
      return id;
    },
    get parentId() {
      return parentId;
    },
  });
</script>

{@render children?.()}
