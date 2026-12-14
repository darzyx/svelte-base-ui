<script lang="ts">
  import { Toast, useToastManager } from '../index.js';

  let anchorEl = $state<HTMLButtonElement | null>(null);
  const manager = useToastManager();
</script>

<button
  type="button"
  bind:this={anchorEl}
  style="position: absolute; top: 200px; left: 100px; width: 80px; height: 20px;"
  onclick={() => {
    manager.add({
      title: 'title',
      positionerProps: { anchor: anchorEl, side: 'bottom' },
    });
  }}
>
  anchor
</button>
<Toast.Viewport>
  {#each manager.toasts as toastItem (toastItem.id)}
    <Toast.Positioner toast={toastItem}>
      <Toast.Root toast={toastItem}>
        <Toast.Arrow data-testid="arrow" />
        <Toast.Title />
      </Toast.Root>
    </Toast.Positioner>
  {/each}
</Toast.Viewport>
