<script lang="ts">
  import { createAnimationsFinished } from '../createAnimationsFinished.svelte.js';

  interface Props {
    firstGetAnimations: () => Animation[];
    secondGetAnimations: () => Animation[];
    onSecondUnmount: () => void;
  }

  let { firstGetAnimations, secondGetAnimations, onSecondUnmount }: Props = $props();

  let secondOpen = $state(false);
  let firstEl = $state.raw<HTMLDivElement | null>(null);
  let secondEl = $state.raw<HTMLDivElement | null>(null);

  const runFirst = createAnimationsFinished(() => firstEl);
  const runSecond = createAnimationsFinished(() => secondEl);

  $effect(() => {
    if (!firstEl) return;
    firstEl.getAnimations = firstGetAnimations;
    const ac = new AbortController();
    runFirst(() => {
      secondOpen = true;
    }, ac.signal);
    return () => ac.abort();
  });

  $effect(() => {
    const isOpen = secondOpen;
    if (!secondEl) return;
    secondEl.getAnimations = secondGetAnimations;
    const ac = new AbortController();
    runSecond(() => {
      if (!secondOpen) {
        onSecondUnmount();
      }
    }, ac.signal);
    void isOpen;
    return () => ac.abort();
  });
</script>

<div bind:this={firstEl}></div>
<div bind:this={secondEl}></div>
