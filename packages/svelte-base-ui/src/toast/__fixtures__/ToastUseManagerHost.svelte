<script lang="ts">
  import { Toast, type UseToastManagerReturn } from '../index.js';
  import ToastUseManagerInner from './ToastUseManagerInner.svelte';

  let {
    mode = 'default',
    listMode = 'default',
    timeout,
    limit,
    onManager,
    twoProviders = false,
  }: {
    mode?:
      | 'default'
      | 'provider-isolation'
      | 'replace-ending'
      | 'no-viewport-replace'
      | 'toggle-viewport-replace'
      | 'transition-status'
      | 'update-key-add'
      | 'update-key-update'
      | 'limit-list'
      | 'limit-upsert'
      | 'dialog'
      | 'dialog-high-priority';
    listMode?:
      | 'default'
      | 'custom-title'
      | 'custom-description'
      | 'custom-type'
      | 'promise'
      | 'title-only'
      | 'dialog';
    timeout?: number;
    limit?: number;
    onManager?: (manager: UseToastManagerReturn<any>) => void;
    twoProviders?: boolean;
  } = $props();
</script>

{#if twoProviders}
  <Toast.Provider>
    <ToastUseManagerInner mode="provider-isolation" label="first" initialTitle="First toast" />
  </Toast.Provider>
  <Toast.Provider>
    <ToastUseManagerInner mode="provider-isolation" label="second" initialTitle="Second toast" />
  </Toast.Provider>
{:else}
  <Toast.Provider {timeout} {limit}>
    <ToastUseManagerInner {mode} {listMode} {onManager} />
  </Toast.Provider>
{/if}
