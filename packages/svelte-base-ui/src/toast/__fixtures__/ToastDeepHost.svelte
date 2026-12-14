<script lang="ts">
  import { Toast, createToastManager } from '../index.js';
  import ToastListFixture from '../../tooltip/__fixtures__/ToastListFixture.svelte';

  let {
    toastManager = createToastManager(),
    timeout = 1000,
    limit = 3,
  }: {
    toastManager?: ReturnType<typeof createToastManager>;
    timeout?: number;
    limit?: number;
  } = $props();
</script>

<Toast.Provider {toastManager} {timeout} {limit}>
  <ToastListFixture />
</Toast.Provider>
