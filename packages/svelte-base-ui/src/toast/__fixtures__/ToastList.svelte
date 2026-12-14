<script lang="ts">
  import { Toast, useToastManager } from '../index.js';

  const manager = useToastManager();
</script>

{#each manager.toasts as toastItem (toastItem.id)}
  <Toast.Root toast={toastItem} data-testid="root">
    <Toast.Title data-testid="title" />
    <Toast.Description data-testid="description" />
    <Toast.Close aria-label="close-press" />
    <Toast.Action data-testid="action" />
  </Toast.Root>
{/each}
