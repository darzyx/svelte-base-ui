<script lang="ts">
  import { Toast, useToastManager } from '../index.js';
  import type { ToastManagerAddOptions } from '../types.js';

  let {
    mode = 'anchored',
    addOptions = {},
  }: {
    mode?: 'anchored' | 'unanchored' | 'override' | 'index';
    addOptions?: Partial<ToastManagerAddOptions<any>>;
  } = $props();

  let anchorEl = $state<HTMLButtonElement | null>(null);
  const manager = useToastManager();
</script>

{#if mode === 'anchored'}
  <button
    type="button"
    bind:this={anchorEl}
    style="position: absolute; top: 200px; left: 100px; width: 80px; height: 20px;"
    onclick={() => {
      manager.add({
        id: 'anchored',
        title: 'title',
        positionerProps: { anchor: anchorEl, side: 'bottom', sideOffset: 8 },
      });
    }}
  >
    anchor
  </button>
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Positioner toast={toastItem} data-testid={toastItem.id}>
        <Toast.Root toast={toastItem}>
          <Toast.Title />
        </Toast.Root>
      </Toast.Positioner>
    {/each}
  </Toast.Viewport>
{:else if mode === 'override'}
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Positioner toast={toastItem} data-testid="positioner" side="left">
        <Toast.Root toast={toastItem}>
          <Toast.Title />
        </Toast.Root>
      </Toast.Positioner>
    {/each}
  </Toast.Viewport>
  <button type="button" onclick={() => manager.add({ title: 'title', ...addOptions })}>add</button>
{:else if mode === 'index'}
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Positioner toast={toastItem} data-testid={toastItem.id}>
        <Toast.Root toast={toastItem}>
          <Toast.Title />
        </Toast.Root>
      </Toast.Positioner>
    {/each}
  </Toast.Viewport>
{:else}
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Positioner toast={toastItem} data-testid={toastItem.id}>
        <Toast.Root toast={toastItem}>
          <Toast.Title />
        </Toast.Root>
      </Toast.Positioner>
    {/each}
  </Toast.Viewport>
  <button type="button" onclick={() => manager.add({ title: 'title', ...addOptions })}>add</button>
{/if}
