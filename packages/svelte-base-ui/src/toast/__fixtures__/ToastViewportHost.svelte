<script lang="ts">
  import { Toast } from '../index.js';
  import type { ToastManager } from '../createToastManager.js';
  import ToastList from './ToastList.svelte';
  import ToastAddButton from './ToastAddButton.svelte';
  import ToastViewportControls from './ToastViewportControls.svelte';

  let {
    mode = 'default',
    timeout,
    limit,
    toastManager,
    portalContainer,
  }: {
    mode?: 'default' | 'outside-provider' | 'iframe-portal' | 'with-close-newest';
    timeout?: number;
    limit?: number;
    toastManager?: ToastManager<any>;
    portalContainer?: HTMLElement | null;
  } = $props();
</script>

{#if mode === 'outside-provider'}
  <Toast.Viewport />
{:else if mode === 'iframe-portal'}
  <Toast.Provider timeout={0}>
    <Toast.Portal container={portalContainer}>
      <Toast.Viewport data-testid="alternate-viewport">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
    <ToastViewportControls mode="iframe-controls" />
  </Toast.Provider>
{:else if mode === 'with-close-newest'}
  <Toast.Provider {timeout} {limit} {toastManager}>
    <Toast.Viewport data-testid="viewport">
      <ToastList />
    </Toast.Viewport>
    <ToastAddButton />
    <ToastViewportControls mode="close-newest" />
  </Toast.Provider>
{:else}
  <Toast.Provider {timeout} {limit} {toastManager}>
    <Toast.Viewport data-testid="viewport">
      <ToastList />
    </Toast.Viewport>
    <ToastAddButton />
  </Toast.Provider>
{/if}
