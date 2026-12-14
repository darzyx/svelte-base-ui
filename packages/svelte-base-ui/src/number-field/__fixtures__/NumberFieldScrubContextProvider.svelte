<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setNumberFieldScrubAreaContext } from '../scrub-area/NumberFieldScrubAreaContext.svelte.js';

  let { children }: { children?: Snippet } = $props();

  const scrubAreaCursorRef: { current: HTMLSpanElement | null } = { current: null };

  setNumberFieldScrubAreaContext({
    isScrubbing: true,
    isTouchInput: false,
    isPointerLockDenied: false,
    scrubAreaCursorRef,
  });
</script>

{@render children?.()}
