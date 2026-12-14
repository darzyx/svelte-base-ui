<script lang="ts">
  import { Portal } from '../../internals/portal/index.js';
  import {
    FloatingFocusManager,
    FloatingPortal,
    FloatingRootStore,
    type PortalContainer,
  } from '../index.js';

  interface Props {
    mode?: 'basic' | 'initially-null' | 'switcher' | 'html-props' | 'aria-owns' | 'lite';
    container?: PortalContainer;
    customRoot?: HTMLElement | null;
  }

  let { mode = 'basic', container, customRoot = null }: Props = $props();

  let open = $state(false);
  let dynamicContainer = $state.raw<HTMLElement | null>(null);
  let renderContainer = $state(false);
  let switchContainer = $state.raw<PortalContainer | undefined>(undefined);
  let floatingEl = $state.raw<HTMLDivElement | null>(null);

  const ariaOwnsStore = new FloatingRootStore({ open: () => true });

  $effect(() => {
    if (mode === 'initially-null') {
      renderContainer = true;
    }
  });

  $effect(() => {
    if (mode === 'aria-owns') {
      ariaOwnsStore.setFloatingElement(floatingEl);
    }
  });
</script>

{#if mode === 'basic'}
  <button type="button" data-testid="reference" onclick={() => (open = !open)}>Toggle</button>
  <FloatingPortal {container}>
    {#if open}
      <div data-testid="floating"></div>
    {/if}
  </FloatingPortal>
{:else if mode === 'initially-null'}
  {#if renderContainer}
    <div bind:this={dynamicContainer} data-testid="root"></div>
  {/if}
  <button type="button" data-testid="reference" onclick={() => (open = !open)}>Toggle</button>
  <FloatingPortal container={dynamicContainer}>
    {#if open}
      <div data-testid="floating"></div>
    {/if}
  </FloatingPortal>
{:else if mode === 'switcher'}
  <button type="button" data-testid="reference" onclick={() => (open = !open)}>Toggle</button>
  <FloatingPortal container={switchContainer}>
    {#if open}
      <div data-testid="floating"></div>
    {/if}
  </FloatingPortal>
  <button type="button" data-testid="use-undefined" onclick={() => (switchContainer = undefined)}>
    Use undefined
  </button>
  <button
    type="button"
    data-testid="use-element"
    onclick={() => (switchContainer = customRoot ?? undefined)}
  >
    Use element
  </button>
{:else if mode === 'html-props'}
  <FloatingPortal data-testid="portal-element" class="closed">
    <div></div>
  </FloatingPortal>
{:else if mode === 'aria-owns'}
  <FloatingPortal id="custom-portal">
    <FloatingFocusManager context={ariaOwnsStore} modal={false}>
      <div bind:this={floatingEl}></div>
    </FloatingFocusManager>
  </FloatingPortal>
{:else if mode === 'lite'}
  <Portal data-testid="lite-portal">
    <div></div>
  </Portal>
{/if}
