<script lang="ts">
  import { untrack } from 'svelte';
  import { createAnimationsFinished } from '../createAnimationsFinished.svelte.js';

  interface Props {
    getAnimations: () => Animation[];
    onFinished: () => void;
    signal?: AbortSignal;
    batch?: boolean;
  }

  let { getAnimations, onFinished, signal, batch = false }: Props = $props();

  let el = $state.raw<HTMLDivElement | null>(null);
  const runOnceAnimationsFinish = createAnimationsFinished(
    () => el,
    () => false,
    untrack(() => batch),
  );

  $effect.pre(() => {
    if (el) {
      el.getAnimations = getAnimations;
    }
  });

  $effect(() => {
    if (el) {
      el.getAnimations = getAnimations;
      runOnceAnimationsFinish(onFinished, signal ?? null);
    }
  });
</script>

<div bind:this={el}></div>
