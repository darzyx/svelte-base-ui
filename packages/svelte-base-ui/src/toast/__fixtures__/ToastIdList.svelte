<script lang="ts">
  import { Toast } from '../index.js';

  const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
  <Toast.Root {toast} data-testid={toast.id}>
    <Toast.Title data-testid={`${toast.id}-title`} />
  </Toast.Root>
{/each}
