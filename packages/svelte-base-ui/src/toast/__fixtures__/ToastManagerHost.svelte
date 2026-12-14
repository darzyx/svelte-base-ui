<script lang="ts">
  import { Toast } from '../index.js';
  import type { ToastManager } from '../createToastManager.js';
  import ToastList from './ToastList.svelte';

  let {
    toastManager,
    buttons = [],
  }: {
    toastManager: ToastManager<any>;
    buttons?: Array<{ label: string; onclick: () => void }>;
  } = $props();
</script>

<Toast.Provider {toastManager}>
  <Toast.Viewport>
    <ToastList />
  </Toast.Viewport>
  {#each buttons as btn (btn.label)}
    <button type="button" onclick={btn.onclick}>{btn.label}</button>
  {/each}
</Toast.Provider>
