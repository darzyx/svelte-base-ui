<script lang="ts">
  import { FloatingRootStore, createFocus } from '../index.js';

  interface Props {
    delay?: number;
  }

  let { delay = 100 }: Props = $props();

  let open = $state(false);
  let refEl = $state.raw<HTMLButtonElement | null>(null);
  let floatingEl = $state.raw<HTMLDivElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange: (nextOpen) => {
      open = nextOpen;
    },
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const focusInteraction = createFocus(rootStore, { delay: () => delay });
  const referenceProps = $derived(focusInteraction().reference ?? {});
  const floatingProps = $derived(focusInteraction().floating ?? {});
</script>

<button type="button" bind:this={refEl} {...referenceProps}></button>
{#if open}
  <div role="tooltip" bind:this={floatingEl} {...floatingProps}></div>
{/if}
