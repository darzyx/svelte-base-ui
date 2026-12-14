<script lang="ts">
  import {
    FloatingRootStore,
    createDelayGroup,
    createHoverFloatingInteraction,
    createHoverReferenceInteraction,
  } from '../index.js';

  interface Props {
    label: string;
  }

  let { label }: Props = $props();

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

  const delayGroup = createDelayGroup(rootStore, { open: () => open });
  const hoverRef = createHoverReferenceInteraction(rootStore, {
    delay: () => () => delayGroup.delayRef.current,
  });
  createHoverFloatingInteraction(rootStore);

  const referenceProps = $derived(hoverRef() ?? {});
</script>

<button
  type="button"
  data-testid="reference-{label}"
  data-instant-phase={delayGroup.isInstantPhase ? '' : undefined}
  bind:this={refEl}
  {...referenceProps}
></button>
{#if open}
  <div data-testid="floating-{label}" bind:this={floatingEl}>
    {label}
  </div>
{/if}
