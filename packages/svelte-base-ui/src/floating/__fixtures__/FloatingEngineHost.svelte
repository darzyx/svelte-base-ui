<script lang="ts">
  import { FloatingRootStore } from '../FloatingRootStore.svelte.js';
  import FloatingPortal from '../FloatingPortal.svelte';
  import FloatingFocusManager from '../FloatingFocusManager.svelte';
  import type { InitialFocusProp, ReturnFocusProp } from '../types.js';
  import { createClick } from '../interactions/createClick.svelte.js';
  import {
    createDismiss,
    type OutsidePressEventOption,
  } from '../interactions/createDismiss.svelte.js';
  import {
    createHoverReferenceInteraction,
    createHoverFloatingInteraction,
  } from '../interactions/createHover.svelte.js';
  import { safePolygon } from '../safePolygon.js';
  import { FOCUSABLE_ATTRIBUTE } from '../utils/constants.js';
  import { mergePropsN } from '../../merge-props/index.js';

  interface Props {
    defaultOpen?: boolean;
    modal?: boolean;
    openOnHover?: boolean;
    delay?: number;
    closeDelay?: number;
    outsidePressEvent?: OutsidePressEventOption;
    initialFocus?: InitialFocusProp;
    returnFocus?: ReturnFocusProp;
    closeOnFocusOut?: boolean;
    onOpenChange?: (open: boolean, details: any) => void;
  }

  let {
    defaultOpen = false,
    modal = false,
    openOnHover = false,
    delay = 0,
    closeDelay = 0,
    outsidePressEvent = 'intentional',
    initialFocus = true,
    returnFocus = true,
    closeOnFocusOut = true,
    onOpenChange,
  }: Props = $props();

  let open = $state((() => defaultOpen)());
  let triggerEl = $state.raw<HTMLButtonElement | null>(null);
  let floatingEl = $state.raw<HTMLDivElement | null>(null);

  const store = new FloatingRootStore({
    open: () => open,
    floatingId: () => 'test-floating',
    onOpenChange(next, details) {
      onOpenChange?.(next, details);
      if (!details.isCanceled) {
        open = next;
      }
    },
  });

  $effect.pre(() => {
    store.setDomReferenceElement(triggerEl);
  });

  $effect.pre(() => {
    store.setFloatingElement(floatingEl);
  });

  const click = createClick(store, {
    enabled: () => true,
  });

  const dismiss = createDismiss(store, {
    enabled: () => true,
    outsidePressEvent: () => outsidePressEvent,
  });

  const hoverRef = createHoverReferenceInteraction(store, {
    enabled: () => openOnHover,
    delay: () => ({ open: delay, close: closeDelay }),
    handleClose: () => safePolygon(),
    getTriggerElement: () => triggerEl,
  });

  createHoverFloatingInteraction(store, {
    enabled: () => openOnHover,
    closeDelay: () => closeDelay,
  });

  const triggerProps = $derived(
    mergePropsN([click().reference, dismiss().reference, hoverRef()]),
  );

  const floatingProps = $derived(
    mergePropsN([dismiss().floating, { [FOCUSABLE_ATTRIBUTE]: '' }]),
  );
</script>

<div>
  <button type="button" data-testid="before">Before</button>
  <button type="button" bind:this={triggerEl} data-testid="trigger" {...triggerProps}>
    Toggle
  </button>
  <button type="button" data-testid="after">After</button>

  {#if open}
    <FloatingPortal>
      <FloatingFocusManager
        context={store}
        {modal}
        {initialFocus}
        {returnFocus}
        {closeOnFocusOut}
      >
        <div
          bind:this={floatingEl}
          role="dialog"
          data-testid="floating"
          {...floatingProps}
        >
          <input data-testid="inside-input" type="text" />
          <button type="button" data-testid="inside-btn">Inside Action</button>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
</div>
