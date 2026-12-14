<script lang="ts">
  import { REASONS } from '../../internals/reasons.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import {
    FloatingRootStore,
    createHoverFloatingInteraction,
    createHoverInteractionSharedState,
    createHoverReferenceInteraction,
    safePolygon,
    type Delay,
  } from '../index.js';

  interface Props {
    mode?:
      | 'basic'
      | 'floating-interaction'
      | 'handle-close-update'
      | 'wrapper-child'
      | 'wrapper-skewed-path'
      | 'wrapper-disabled-child'
      | 'wrapper-reopen-transition'
      | 'wrapper-reopen-external'
      | 'reason';
    block?: boolean;
    delay?: Delay;
    closeDelay?: number;
    restMs?: number;
    onOpenChange?: (open: boolean, details: { reason: string }) => void;
    onBlockPointerEvents?: (val: boolean | undefined) => void;
    onCloseFromHoverReady?: (fn: () => void) => void;
  }

  let {
    mode = 'basic',
    block = false,
    delay,
    closeDelay,
    restMs,
    onOpenChange,
    onBlockPointerEvents,
    onCloseFromHoverReady,
  }: Props = $props();

  let open = $state(false);
  $effect.pre(() => {
    if (
      mode === 'wrapper-child' ||
      mode === 'wrapper-skewed-path' ||
      mode === 'wrapper-disabled-child' ||
      mode === 'wrapper-reopen-transition' ||
      mode === 'wrapper-reopen-external'
    ) {
      open = true;
    }
  });
  let refEl = $state.raw<Element | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);
  let triggerEl = $state.raw<Element | null>(null);
  let otherTriggerEl = $state.raw<Element | null>(null);
  let disabledTriggerEl = $state.raw<Element | null>(null);

  const rootStore = new FloatingRootStore({
    open: () => open,
    transitionStatus: () =>
      mode === 'wrapper-reopen-transition' ? (open ? undefined : 'ending') : undefined,
    onOpenChange(nextOpen, details) {
      onOpenChange?.(nextOpen, details);
      open = nextOpen;
    },
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  $effect(() => {
    if (mode === 'wrapper-skewed-path') {
      if (refEl) {
        rootStore.context.triggerElements.add('trigger', refEl as HTMLElement);
      }
      if (otherTriggerEl) {
        rootStore.context.triggerElements.add('other-trigger', otherTriggerEl as HTMLElement);
      }
    }
    if (mode === 'wrapper-disabled-child' && disabledTriggerEl) {
      rootStore.context.triggerElements.add('disabled-trigger', disabledTriggerEl as HTMLElement);
    }
  });

  $effect(() => {
    onCloseFromHoverReady?.(() => {
      rootStore.setOpen(
        false,
        createChangeEventDetails(REASONS.triggerHover, new MouseEvent('mouseleave')),
      );
    });
  });

  const isWrapperMode = $derived(
    mode === 'wrapper-child' ||
      mode === 'wrapper-skewed-path' ||
      mode === 'wrapper-disabled-child' ||
      mode === 'wrapper-reopen-transition' ||
      mode === 'wrapper-reopen-external',
  );

  const hoverRefProps = createHoverReferenceInteraction(rootStore, {
    handleClose: () =>
      mode === 'handle-close-update' ? safePolygon({ blockPointerEvents: block }) : null,
    mouseOnly: () => isWrapperMode,
    move: () => (isWrapperMode ? false : true),
    restMs: () =>
      mode === 'wrapper-child' ||
      mode === 'wrapper-skewed-path' ||
      mode === 'wrapper-disabled-child'
        ? 100
        : (restMs ?? 0),
    delay: () => {
      if (
        mode === 'wrapper-child' ||
        mode === 'wrapper-skewed-path' ||
        mode === 'wrapper-disabled-child'
      ) {
        return { close: 0 };
      }
      if (mode === 'wrapper-reopen-transition' || mode === 'wrapper-reopen-external') {
        return { open: 500, close: 0 };
      }
      if (mode === 'floating-interaction') {
        return { close: closeDelay };
      }
      return delay ?? 0;
    },
    getTriggerElement: () => triggerEl,
    isClosing: () => (mode === 'wrapper-reopen-external' ? !open : undefined),
  });

  const sharedHover = createHoverInteractionSharedState(rootStore);

  $effect(() => {
    if (mode === 'handle-close-update') {
      void block;
      onBlockPointerEvents?.(sharedHover.handleCloseOptions?.blockPointerEvents);
    }
  });

  createHoverFloatingInteraction(rootStore, {
    enabled: () => mode === 'basic' || mode === 'floating-interaction',
    closeDelay: () => (mode === 'floating-interaction' ? (closeDelay ?? 0) : 0),
  });

  const refProps = $derived(hoverRefProps() ?? {});
</script>

{#if mode === 'handle-close-update'}
  <!-- head-less render -->
{:else if mode === 'wrapper-child'}
  <div data-testid="wrapper" {...refProps}>
    <button
      data-testid="trigger"
      aria-label="trigger"
      bind:this={refEl}
      {@attach (node) => {
        triggerEl = node;
      }}
    ></button>
  </div>
  {#if open}
    <div role="tooltip" bind:this={floatingEl}></div>
  {/if}
{:else if mode === 'wrapper-skewed-path'}
  <div data-testid="wrapper" {...refProps}>
    <button
      data-testid="trigger"
      aria-label="trigger"
      bind:this={refEl}
      {@attach (node) => {
        triggerEl = node;
      }}
    >
      <span data-testid="child"></span>
    </button>
  </div>
  <button data-testid="other-trigger" aria-label="other" bind:this={otherTriggerEl}></button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl}></div>
  {/if}
{:else if mode === 'wrapper-disabled-child'}
  <button
    data-testid="active-trigger"
    aria-label="active"
    bind:this={refEl}
    {@attach (node) => {
      triggerEl = node;
    }}
  ></button>
  <div data-testid="inactive-wrapper" {...refProps}>
    <button
      data-testid="disabled-trigger"
      aria-label="disabled"
      data-trigger-disabled
      bind:this={disabledTriggerEl}
    ></button>
  </div>
  {#if open}
    <div role="tooltip" bind:this={floatingEl}></div>
  {/if}
{:else if mode === 'wrapper-reopen-transition' || mode === 'wrapper-reopen-external'}
  <div
    data-testid="wrapper"
    {...refProps}
    {@attach (node) => {
      triggerEl = node;
    }}
  >
    <button data-testid="trigger" aria-label="trigger" bind:this={refEl}></button>
  </div>
  {#if open}
    <div role="tooltip" bind:this={floatingEl}></div>
  {/if}
{:else}
  <button
    aria-label="trigger"
    {...refProps}
    bind:this={refEl}
    {@attach (node) => {
      triggerEl = node;
    }}
  ></button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl}></div>
  {/if}
{/if}
