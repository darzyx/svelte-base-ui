<script lang="ts">
  import { untrack } from 'svelte';
  import { mergeProps } from '../../merge-props/index.js';
  import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    FloatingRootStore,
    createClick,
    createHoverFloatingInteraction,
    createHoverReferenceInteraction,
  } from '../index.js';

  interface Props {
    initialOpen?: boolean;
    onOpenChange?: (open: boolean, details: BaseUIChangeEventDetails<any>) => void;
    typeable?: boolean;
    withHover?: boolean;
    enabled?: boolean;
    event?: 'click' | 'mousedown' | 'mousedown-only';
    toggle?: boolean;
    ignoreMouse?: boolean;
    stickIfOpen?: boolean;
    touchOpenDelay?: number;
    reason?: typeof REASONS.triggerPress | typeof REASONS.inputPress;
  }

  let {
    initialOpen = false,
    onOpenChange,
    typeable = false,
    withHover = false,
    enabled = true,
    event = 'click',
    toggle = true,
    ignoreMouse = false,
    stickIfOpen = true,
    touchOpenDelay = 0,
    reason,
  }: Props = $props();

  let open = $state(untrack(() => initialOpen));
  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange: (nextOpen, details) => {
      onOpenChange?.(nextOpen, details);
      open = nextOpen;
    },
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const enableHover = untrack(() => withHover);
  const hoverRef = enableHover ? createHoverReferenceInteraction(rootStore) : null;
  if (enableHover) {
    createHoverFloatingInteraction(rootStore);
  }

  const clickInteraction = createClick(rootStore, {
    enabled: () => enabled,
    event: () => event,
    toggle: () => toggle,
    ignoreMouse: () => ignoreMouse,
    stickIfOpen: () => stickIfOpen,
    touchOpenDelay: () => touchOpenDelay,
    reason: untrack(() => reason),
  });

  const referenceProps = $derived(
    mergeProps(hoverRef?.() ?? {}, clickInteraction().reference ?? {}),
  );
  const floatingProps = $derived(clickInteraction().floating ?? {});
</script>

{#if typeable}
  <input data-testid="reference" bind:this={refEl} {...referenceProps} />
{:else}
  <button type="button" data-testid="reference" bind:this={refEl} {...referenceProps}></button>
{/if}
{#if open}
  <div role="tooltip" bind:this={floatingEl} {...floatingProps}></div>
{/if}
