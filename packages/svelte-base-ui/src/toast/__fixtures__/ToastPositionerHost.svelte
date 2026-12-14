<script lang="ts">
  import { Toast } from '../index.js';
  import type { ToastManager } from '../createToastManager.js';
  import type { ToastManagerAddOptions, ToastObject } from '../types.js';
  import ToastPositionerInner from './ToastPositionerInner.svelte';

  let {
    mode = 'unanchored',
    addOptions,
    toastManager,
    timeout,
    toast = { id: 'test', title: 'Toast title' },
  }: {
    mode?: 'anchored' | 'unanchored' | 'override' | 'index' | 'outside-provider';
    addOptions?: Partial<ToastManagerAddOptions<any>>;
    toastManager?: ToastManager;
    timeout?: number;
    toast?: ToastObject<any>;
  } = $props();
</script>

{#if mode === 'outside-provider'}
  <Toast.Positioner {toast} />
{:else}
  <Toast.Provider {toastManager} {timeout}>
    <ToastPositionerInner {mode} {addOptions} />
  </Toast.Provider>
{/if}
