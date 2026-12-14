<script lang="ts">
  import FloatingDelayGroup from '../../floating/FloatingDelayGroup.svelte';
  import type { TooltipProviderProps } from '../types.js';

  const OPEN_DELAY = 600;

  let {
    delay = OPEN_DELAY,
    closeDelay = 0,
    timeout = 400,
    children,
  }: TooltipProviderProps = $props();
</script>

<FloatingDelayGroup delay={{ open: delay, close: closeDelay }} timeoutMs={timeout}>
  {@render children?.()}
</FloatingDelayGroup>
