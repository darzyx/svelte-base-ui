<script lang="ts">
  import { Toast } from '../index.js';
  import ToastArrowAnchoredInner from './ToastArrowAnchoredInner.svelte';

  let {
    mode = 'anchored',
  }: {
    mode?: 'anchored' | 'outside-positioner';
  } = $props();
</script>

{#if mode === 'outside-positioner'}
  <Toast.Provider>
    <Toast.Arrow />
  </Toast.Provider>
{:else}
  <Toast.Provider>
    <ToastArrowAnchoredInner />
  </Toast.Provider>
{/if}
