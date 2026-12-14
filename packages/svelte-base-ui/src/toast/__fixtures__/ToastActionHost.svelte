<script lang="ts">
  import { Toast } from '../index.js';
  import ToastList from './ToastList.svelte';
  import ToastAddButton from './ToastAddButton.svelte';
  import type { ToastManagerAddOptions, ToastObject } from '../types.js';

  let {
    mode = 'manager',
    addOptions,
    toast = { id: 'test', title: 'title' },
  }: {
    mode?: 'manager' | 'render-empty' | 'render-with-content';
    addOptions?: ToastManagerAddOptions<any>;
    toast?: ToastObject<any>;
  } = $props();
</script>

{#if mode === 'manager'}
  <Toast.Provider>
    <Toast.Viewport>
      <ToastList />
    </Toast.Viewport>
    <ToastAddButton options={addOptions} />
  </Toast.Provider>
{:else if mode === 'render-empty'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast}>
        <Toast.Action>
          {#snippet render(props)}
            <button type="button" data-testid="action-render" {...props}></button>
          {/snippet}
        </Toast.Action>
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'render-with-content'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast}>
        <Toast.Action>
          {#snippet render(props)}
            <button type="button" {...props}>{toast.actionProps?.children}</button>
          {/snippet}
        </Toast.Action>
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{/if}
