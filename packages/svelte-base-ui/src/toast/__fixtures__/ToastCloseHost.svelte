<script lang="ts">
  import { Toast } from '../index.js';
  import ToastList from './ToastList.svelte';
  import ToastAddButton from './ToastAddButton.svelte';
  import type { ToastManagerAddOptions } from '../types.js';

  let {
    addOptions,
  }: {
    addOptions?: ToastManagerAddOptions<any>;
  } = $props();
</script>

<Toast.Provider>
  <Toast.Viewport data-testid="viewport">
    <ToastList />
  </Toast.Viewport>
  <ToastAddButton options={addOptions} />
</Toast.Provider>
