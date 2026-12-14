<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Toast } from '../index.js';
  import type { ToastObject } from '../types.js';

  let {
    mode = 'root',
    toast = {
      id: 'test',
      title: 'Toast title',
      description: 'Toast description',
      actionProps: { children: 'action' },
    },
    children,
  }: {
    mode?: 'provider' | 'viewport' | 'root' | 'positioner';
    toast?: ToastObject<any>;
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'provider'}
  <Toast.Provider>
    {@render children?.()}
  </Toast.Provider>
{:else if mode === 'viewport'}
  <Toast.Provider>
    <Toast.Viewport>
      {@render children?.()}
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'positioner'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Positioner {toast}>
        {@render children?.()}
      </Toast.Positioner>
    </Toast.Viewport>
  </Toast.Provider>
{:else}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast}>
        {@render children?.()}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{/if}
