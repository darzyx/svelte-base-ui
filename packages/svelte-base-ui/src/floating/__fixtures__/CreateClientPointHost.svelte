<script lang="ts">
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { FloatingRootStore, createClientPoint } from '../index.js';

  interface Props {
    enabled?: boolean;
    axis?: 'both' | 'x' | 'y';
    useTriggerProps?: boolean;
    openWithFocusEvent?: boolean;
  }

  let {
    enabled = true,
    axis,
    useTriggerProps = false,
    openWithFocusEvent = false,
  }: Props = $props();

  let isOpen = $state(false);
  let refEl = $state.raw<HTMLDivElement | null>(null);
  let floatingEl = $state.raw<HTMLDivElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => isOpen,
    onOpenChange: (nextOpen) => {
      isOpen = nextOpen;
    },
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const clientPoint = createClientPoint(rootStore, {
    enabled: () => enabled,
    axis: () => axis ?? 'both',
  });

  const activeReference = $derived(rootStore.positionReference ?? rootStore.referenceElement);
  const rect = $derived.by(() => {
    // Depend on open too so opening re-reads the virtual element (matching React re-render)
    void isOpen;
    return activeReference?.getBoundingClientRect();
  });

  const referenceProps = $derived(
    useTriggerProps ? (clientPoint().trigger ?? {}) : (clientPoint().reference ?? {}),
  );
  const floatingProps = $derived(clientPoint().floating ?? {});

  function handleButtonClick(): void {
    if (!openWithFocusEvent) {
      isOpen = !isOpen;
      return;
    }

    rootStore.setOpen(
      true,
      createChangeEventDetails(
        REASONS.triggerFocus,
        new FocusEvent('focus'),
        rootStore.domReferenceElement as HTMLElement,
      ),
    );
  }
</script>

<div
  data-testid="reference"
  bind:this={refEl}
  {...referenceProps}
  style="width: 0px; height: 0px; pointer-events: none;"
>
  Reference
</div>
{#if isOpen}
  <div
    data-testid="floating"
    bind:this={floatingEl}
    {...floatingProps}
    style="pointer-events: none;"
  >
    Floating
  </div>
{/if}
<button type="button" onclick={handleButtonClick}>Toggle</button>
<span data-testid="x">{rect?.x}</span>
<span data-testid="y">{rect?.y}</span>
<span data-testid="width">{rect?.width}</span>
<span data-testid="height">{rect?.height}</span>
