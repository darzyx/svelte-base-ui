<script lang="ts">
  import { Toast, useToastManager } from '../index.js';

  let count = $state(0);
  const manager = useToastManager();
</script>

<button
  type="button"
  onclick={() => {
    const next = count + 1;
    count = next;
    manager.add({ title: `toast-${next}` });
  }}
>
  add
</button>
<Toast.Viewport data-testid="viewport">
  {#each manager.toasts as toastItem (toastItem.id)}
    <Toast.Root toast={toastItem}>
      <Toast.Content data-testid={`content-${toastItem.title}`}>
        <Toast.Title />
      </Toast.Content>
    </Toast.Root>
  {/each}
</Toast.Viewport>
