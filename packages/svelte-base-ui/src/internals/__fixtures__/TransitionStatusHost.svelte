<script lang="ts">
  import { createTransitionStatus } from '../createTransitionStatus.svelte.js';

  interface Props {
    open: boolean;
  }

  let { open }: Props = $props();

  const status = createTransitionStatus(() => open);
</script>

<div data-testid="status" data-status={status.transitionStatus ?? 'none'}></div>
