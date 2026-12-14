<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Timeout } from '../utils/timeout.svelte.js';
  import type { Delay } from './types.js';
  import { getDelay } from './interactions/hoverShared.js';
  import { setDelayGroupContext } from './FloatingDelayGroupContext.svelte.js';

  interface Props {
    delay: Delay;
    timeoutMs?: number | undefined;
    children?: Snippet | undefined;
  }

  let { delay, timeoutMs = 0, children }: Props = $props();

  const delayRef: { current: Delay } = { current: (() => delay)() };
  const initialDelayRef: { current: Delay } = { current: (() => delay)() };
  const currentIdRef: { current: string | symbol | null | undefined } = { current: null };
  const currentContextRef: {
    current: {
      onOpenChange: (open: boolean, eventDetails: any) => void;
      setIsInstantPhase: (value: boolean) => void;
    } | null;
  } = { current: null };
  const timeout = Timeout.create();

  $effect.pre(() => {
    initialDelayRef.current = delay;

    if (!currentIdRef.current) {
      delayRef.current = delay;
      return;
    }

    delayRef.current = {
      open: getDelay(delayRef.current, 'open'),
      close: getDelay(delay, 'close'),
    };
  });

  setDelayGroupContext({
    hasProvider: true,
    get timeoutMs() {
      return timeoutMs;
    },
    delayRef,
    initialDelayRef,
    currentIdRef,
    currentContextRef,
    timeout,
  });
</script>

{@render children?.()}
