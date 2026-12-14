<script lang="ts">
  import FloatingDelayGroup from '../../floating/FloatingDelayGroup.svelte';
  import { setTooltipProviderContext } from './TooltipProviderContext.svelte.js';
  import type { TooltipProviderProps } from '../types.js';

  let { delay, closeDelay, timeout = 400, children }: TooltipProviderProps = $props();

  setTooltipProviderContext({
    get delay() {
      return delay;
    },
  });
</script>

<FloatingDelayGroup delay={{ open: delay, close: closeDelay }} timeoutMs={timeout}>
  {@render children?.()}
</FloatingDelayGroup>
