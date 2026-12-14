<script lang="ts">
  import { Toast } from '../index.js';
  import ToastProviderEffectChild from './ToastProviderEffectChild.svelte';

  let {
    scenario,
    timeout = 5000,
    limit = 3,
    active = false,
    onClose,
    observeToasts,
  }: {
    scenario: 'timeout' | 'limit';
    timeout?: number;
    limit?: number;
    active?: boolean;
    onClose?: () => void;
    observeToasts?: (toasts: Array<{ id: string; limited: boolean | undefined }>) => void;
  } = $props();
</script>

{#if scenario === 'timeout'}
  <Toast.Provider {timeout}>
    <ToastProviderEffectChild mode="add-single" {active} {onClose} />
  </Toast.Provider>
{:else}
  <Toast.Provider {limit}>
    <ToastProviderEffectChild mode="add-two" {active} />
    <ToastProviderEffectChild mode="observe" {active} {observeToasts} />
  </Toast.Provider>
{/if}
