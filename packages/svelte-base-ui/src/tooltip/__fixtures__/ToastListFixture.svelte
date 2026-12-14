<script lang="ts">
  import { Toast, useToastManager } from '../../toast/index.js';

  const manager = useToastManager();
</script>

<button
  type="button"
  data-testid="add-toast"
  onclick={() => manager.add({ title: 'Saved', description: 'Changes stored.' })}
>
  Add Toast
</button>

<Toast.Portal>
  <Toast.Viewport data-testid="toast-viewport">
    {#each manager.toasts as toast (toast.id)}
      <Toast.Root {toast} data-testid={`toast-${toast.id}`}>
        <Toast.Content>
          <Toast.Title data-testid="toast-title" />
          <Toast.Description data-testid="toast-desc" />
          <Toast.Action data-testid="toast-action" />
          <Toast.Close data-testid="toast-close">Dismiss</Toast.Close>
        </Toast.Content>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
</Toast.Portal>
