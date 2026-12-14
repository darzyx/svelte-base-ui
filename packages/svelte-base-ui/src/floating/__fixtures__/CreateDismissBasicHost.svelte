<script lang="ts">
  import { expect } from 'vitest';
  import { REASONS } from '../../internals/reasons.js';
  import { mergeProps } from '../../merge-props/index.js';
  import {
    FloatingFocusManager,
    FloatingPortal,
    FloatingRootStore,
    createDismiss,
    createFocus,
    type OutsidePressEventOption,
  } from '../index.js';

  interface Props {
    mode?:
      | 'basic'
      | 'cancel'
      | 'persistent'
      | 'reopen-toggle'
      | 'focus-manager'
      | 'shadow-portal'
      | 'shadow-portal-focus'
      | 'portaled-child'
      | 'without-tree'
      | 'open-on-pointerdown'
      | 'scrubber';
    escapeKey?: boolean;
    outsidePress?: boolean | ((event: MouseEvent | TouchEvent) => boolean);
    outsidePressEvent?: OutsidePressEventOption;
    referencePress?: boolean;
    onClose?: () => void;
    shadowRoot?: ShadowRoot;
    onStoreReady?: (store: FloatingRootStore) => void;
  }

  let {
    mode = 'basic',
    escapeKey,
    outsidePress,
    outsidePressEvent,
    referencePress,
    onClose,
    shadowRoot,
    onStoreReady,
  }: Props = $props();

  let open = $state(true);
  let refEl = $state.raw<HTMLElement | null>(null);
  let floatingEl = $state.raw<HTMLElement | null>(null);

  $effect.pre(() => {
    if (mode === 'open-on-pointerdown') {
      open = false;
    }
  });

  const rootStore = new FloatingRootStore({
    open: () => open,
    onOpenChange(openArg, details) {
      if (mode === 'cancel') {
        details.cancel();
        open = true;
        return;
      }
      open = openArg;
      if (mode === 'basic') {
        const reason = details.reason;
        if (outsidePress) {
          expect(reason).toBe(REASONS.outsidePress);
        } else if (escapeKey) {
          expect(reason).toBe(REASONS.escapeKey);
          if (!openArg) {
            onClose?.();
          }
        } else if (referencePress) {
          expect(reason).toBe(REASONS.triggerPress);
        }
      }
    },
  });

  $effect(() => {
    onStoreReady?.(rootStore);
  });

  $effect(() => {
    rootStore.setReferenceElement(refEl);
    rootStore.setFloatingElement(floatingEl);
  });

  const dismiss = createDismiss(rootStore, {
    escapeKey: () => escapeKey ?? true,
    outsidePress: () => outsidePress ?? true,
    outsidePressEvent: () => outsidePressEvent ?? 'sloppy',
    referencePress: () => referencePress ?? false,
  });

  const referenceProps = $derived(dismiss().reference ?? {});
  const floatingProps = $derived(dismiss().floating ?? {});

  // For 'without-tree' mode: inner tooltip inside popover
  let tooltipOpen = $state(false);
  let tooltipRefEl = $state.raw<HTMLElement | null>(null);
  let tooltipFloatingEl = $state.raw<HTMLElement | null>(null);

  const tooltipStore = new FloatingRootStore({
    open: () => tooltipOpen,
    onOpenChange(next) {
      tooltipOpen = next;
    },
  });

  $effect(() => {
    tooltipStore.setReferenceElement(tooltipRefEl);
    tooltipStore.setFloatingElement(tooltipFloatingEl);
  });

  const tooltipFocus = createFocus(tooltipStore, {
    enabled: () => mode === 'without-tree',
  });
  const tooltipDismiss = createDismiss(tooltipStore, {
    enabled: () => mode === 'without-tree',
  });

  const tooltipRefProps = $derived(
    mergeProps(tooltipFocus().reference ?? {}, tooltipDismiss().reference ?? {}),
  );
  const tooltipFloatProps = $derived(
    mergeProps(tooltipFocus().floating ?? {}, tooltipDismiss().floating ?? {}),
  );
</script>

{#if mode === 'basic' || mode === 'cancel'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl} {...floatingProps}>
      <input />
    </div>
  {/if}
{:else if mode === 'persistent'}
  <button bind:this={refEl} {...referenceProps}></button>
  <button onclick={() => (open = true)}>open</button>
  <button onclick={() => (open = false)}>close</button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl} {...floatingProps}>
      <input />
    </div>
  {/if}
{:else if mode === 'reopen-toggle'}
  <button
    bind:this={refEl}
    {...mergeProps(referenceProps, {
      onclick: () => {
        open = !open;
      },
    })}
  ></button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl} {...floatingProps}></div>
  {/if}
{:else if mode === 'focus-manager'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <FloatingFocusManager context={rootStore}>
      <div role="dialog" bind:this={floatingEl} {...floatingProps}></div>
    </FloatingFocusManager>
  {/if}
{:else if mode === 'shadow-portal'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <FloatingPortal container={shadowRoot}>
      <div role="dialog" bind:this={floatingEl} {...floatingProps}></div>
    </FloatingPortal>
  {/if}
{:else if mode === 'shadow-portal-focus'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <FloatingPortal container={shadowRoot}>
      <FloatingFocusManager context={rootStore}>
        <div role="dialog" bind:this={floatingEl} {...floatingProps}></div>
      </FloatingFocusManager>
    </FloatingPortal>
  {/if}
{:else if mode === 'portaled-child'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <div bind:this={floatingEl} {...floatingProps}>
      <FloatingPortal>
        <button data-testid="portaled-button" aria-label="portaled"></button>
      </FloatingPortal>
    </div>
  {/if}
{:else if mode === 'without-tree'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <div role="dialog" bind:this={floatingEl} {...floatingProps}>
      <button data-testid="focus-button" bind:this={tooltipRefEl} {...tooltipRefProps}></button>
    </div>
  {/if}
  {#if tooltipOpen}
    <div role="tooltip" bind:this={tooltipFloatingEl} {...tooltipFloatProps}></div>
  {/if}
{:else if mode === 'open-on-pointerdown'}
  <button onpointerdown={() => (open = true)}>Open</button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl} {...floatingProps}></div>
  {/if}
{:else if mode === 'scrubber'}
  <button bind:this={refEl} {...referenceProps}></button>
  {#if open}
    <div role="tooltip" bind:this={floatingEl} {...floatingProps}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div data-testid="scrubber" onpointerdown={(event) => event.preventDefault()}></div>
    </div>
  {/if}
{/if}
