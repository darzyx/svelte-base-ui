<script lang="ts">
  import { createAnimationsFinished } from '../createAnimationsFinished.svelte.js';

  interface Props {
    firstAnimation: Animation;
    secondAnimation: Animation;
    onGetAnimationsCall: (index: number) => void;
    onCommit: () => void;
  }

  let { firstAnimation, secondAnimation, onGetAnimationsCall, onCommit }: Props = $props();

  let mounted0 = $state(true);
  let mounted1 = $state(true);
  let el0 = $state.raw<HTMLDivElement | null>(null);
  let el1 = $state.raw<HTMLDivElement | null>(null);

  const run0 = createAnimationsFinished(
    () => el0,
    () => false,
    true,
  );
  const run1 = createAnimationsFinished(
    () => el1,
    () => false,
    true,
  );

  $effect(() => {
    void mounted0;
    void mounted1;
    onCommit();
  });

  $effect(() => {
    if (!el0) return;
    el0.getAnimations = () => {
      onGetAnimationsCall(0);
      return [firstAnimation];
    };
    run0(() => {
      mounted0 = false;
    });
  });

  $effect(() => {
    if (!el1) return;
    el1.getAnimations = () => {
      onGetAnimationsCall(1);
      return [secondAnimation];
    };
    run1(() => {
      mounted1 = false;
    });
  });
</script>

{#if mounted0}
  <div data-testid="item-0" bind:this={el0}></div>
{/if}
{#if mounted1}
  <div data-testid="item-1" bind:this={el1}></div>
{/if}
