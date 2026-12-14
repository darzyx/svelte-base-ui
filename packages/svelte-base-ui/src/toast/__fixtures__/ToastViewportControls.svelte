<script lang="ts">
  import { useToastManager } from '../index.js';

  let {
    mode = 'close-newest',
  }: {
    mode?: 'close-newest' | 'iframe-controls';
  } = $props();

  const manager = useToastManager();
</script>

{#if mode === 'iframe-controls'}
  <button type="button" onclick={() => manager.add({ title: 'title' })}>
    add alternate toast
  </button>
  <button type="button" onclick={() => manager.close(manager.toasts[0]?.id)}>
    close alternate toast
  </button>
{:else}
  <button
    type="button"
    onclick={() => {
      manager.close(manager.toasts[0]?.id);
    }}
  >
    close newest
  </button>
{/if}
