<script lang="ts">
  import { untrack } from 'svelte';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import {
    scheduleTooltipDelayGroupReset,
    setTooltipProviderContext,
    type TooltipDelayGroup,
  } from './TooltipProviderContext.svelte.js';
  import type { TooltipProviderProps } from '../types.js';

  let { delay, closeDelay, timeout = 400, children }: TooltipProviderProps = $props();

  const group: TooltipDelayGroup = untrack(() => ({
    delay,
    closeDelay,
    timeout,
    timer: new Timeout(),
    current: null,
  }));

  $effect(() => {
    return () => {
      group.timer.clear();
      group.current = null;
    };
  });

  $effect.pre(() => {
    group.delay = delay;
    group.closeDelay = closeDelay;

    if (group.timeout !== timeout) {
      group.timeout = timeout;
      if (group.timer.isStarted()) {
        scheduleTooltipDelayGroupReset(group);
      }
    }
  });

  setTooltipProviderContext(group);
</script>

{@render children?.()}
