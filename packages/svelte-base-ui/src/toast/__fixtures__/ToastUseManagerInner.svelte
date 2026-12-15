<script lang="ts">
  import { untrack } from 'svelte';
  import { Toast, useToastManager } from '../index.js';
  import { Dialog } from '../../dialog/index.js';
  import ToastList from './ToastList.svelte';

  let {
    mode = 'default',
    label = '',
    initialTitle = '',
    onManager,
    listMode = 'default',
  }: {
    mode?:
      | 'default'
      | 'provider-isolation'
      | 'replace-ending'
      | 'no-viewport-replace'
      | 'toggle-viewport-replace'
      | 'transition-status'
      | 'update-key-add'
      | 'update-key-update'
      | 'limit-list'
      | 'limit-upsert'
      | 'dialog'
      | 'dialog-high-priority';
    label?: string;
    initialTitle?: string;
    onManager?: (manager: ReturnType<typeof useToastManager>) => void;
    listMode?:
      | 'default'
      | 'custom-title'
      | 'custom-description'
      | 'custom-type'
      | 'promise'
      | 'title-only'
      | 'dialog';
  } = $props();

  const manager = useToastManager();
  untrack(() => onManager)?.(manager);

  let lastId = $state<string | null>(null);
  let showViewport = $state(false);
  let count = $state(0);
  let dialogOpen = $state(false);
</script>

{#if mode === 'provider-isolation'}
  <Toast.Viewport>
    {#each manager.toasts as toast (toast.id)}
      <Toast.Root {toast}>
        <Toast.Title>{toast.title}</Toast.Title>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <button
    type="button"
    onclick={() => {
      lastId = manager.add({ title: initialTitle });
    }}
  >
    add {label}
  </button>
  <button
    type="button"
    onclick={() => {
      if (lastId) {
        manager.update(lastId, { title: `${initialTitle} updated` });
      }
    }}
  >
    update {label}
  </button>
{:else if mode === 'replace-ending'}
  <Toast.Viewport>
    <ToastList />
  </Toast.Viewport>
  <button
    type="button"
    onclick={() => {
      lastId = manager.add({ id: 'save', title: 'Saving…', timeout: 0 });
    }}
  >
    add
  </button>
  <button
    type="button"
    onclick={() => {
      if (lastId) manager.close(lastId);
    }}
  >
    close
  </button>
  <button
    type="button"
    onclick={() => {
      lastId = manager.add({ id: 'save', title: 'Saved', timeout: 0 });
    }}
  >
    re-add
  </button>
  <div data-testid="toast-count">{manager.toasts.length}</div>
{:else if mode === 'no-viewport-replace'}
  <div data-testid="toast-count">{manager.toasts.length}</div>
{:else if mode === 'toggle-viewport-replace'}
  {#if showViewport}
    <Toast.Viewport>
      <ToastList />
    </Toast.Viewport>
  {/if}
  <button type="button" onclick={() => (showViewport = true)}>show viewport</button>
  <div data-testid="toast-count">{manager.toasts.length}</div>
{:else if mode === 'transition-status'}
  {#each manager.toasts as toast (toast.id)}
    <div data-testid="title-value">{toast.title}</div>
    <div data-testid="transition-status">{toast.transitionStatus}</div>
  {/each}
{:else if mode === 'update-key-add' || mode === 'update-key-update'}
  {#each manager.toasts as toast (toast.id)}
    <div data-testid="update-key">{toast.updateKey}</div>
  {/each}
{:else if mode === 'limit-list'}
  <Toast.Viewport>
    {#each manager.toasts as t (t.id)}
      <Toast.Root toast={t} data-testid={t.title}>
        <Toast.Close data-testid={`close-${t.title}`} />
      </Toast.Root>
    {/each}
    <button
      type="button"
      onclick={() => {
        count += 1;
        manager.add({ title: `toast-${count}` });
      }}
    >
      add
    </button>
  </Toast.Viewport>
{:else if mode === 'limit-upsert'}
  <Toast.Viewport>
    {#each manager.toasts as toast (toast.id)}
      <Toast.Root {toast} data-testid={String(toast.title)}>
        <Toast.Title />
      </Toast.Root>
    {/each}
    <button
      type="button"
      onclick={() => {
        manager.add({ id: 'save', title: 'Saving…', timeout: 0 });
      }}
    >
      add save
    </button>
    <button
      type="button"
      onclick={() => {
        manager.add({ id: 'other', title: 'Other toast', timeout: 0 });
      }}
    >
      add other
    </button>
    <button
      type="button"
      onclick={() => {
        manager.add({ id: 'save', title: 'Saved', timeout: 0 });
      }}
    >
      upsert save
    </button>
  </Toast.Viewport>
{:else if mode === 'dialog'}
  <Toast.Viewport>
    {#each manager.toasts as toast (toast.id)}
      <Toast.Root {toast} data-testid="toast-root">
        <Toast.Title data-testid="toast-title">{toast.title}</Toast.Title>
        <Toast.Description data-testid="toast-description">{toast.description}</Toast.Description>
        <Toast.Close data-testid="toast-close" aria-label="close" />
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <button type="button" onclick={() => (dialogOpen = true)}>open dialog</button>
  <Dialog.Root bind:open={dialogOpen}>
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Popup>
        <button
          type="button"
          onclick={() =>
            manager.add({
              title: 'Toast in dialog',
              description: 'This toast is in a dialog',
            })}
        >
          add
        </button>
        <Dialog.Close />
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if mode === 'dialog-high-priority'}
  <Toast.Viewport>
    {#each manager.toasts as toast (toast.id)}
      <Toast.Root {toast} data-testid="toast-root">
        <Toast.Title data-testid="toast-title">{toast.title}</Toast.Title>
        <Toast.Description data-testid="toast-description">{toast.description}</Toast.Description>
        <Toast.Close data-testid="toast-close" aria-label="close" />
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <Dialog.Root open={true}>
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Popup>
        <button
          type="button"
          onclick={() => {
            manager.add({
              title: 'High priority toast',
              description: 'This is urgent',
              priority: 'high',
            });
          }}
        >
          add
        </button>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else}
  <Toast.Viewport>
    {#if listMode === 'custom-title'}
      {#each manager.toasts as t (t.id)}
        <Toast.Root toast={t} data-testid="root">
          <Toast.Title data-testid="title">{t.title}</Toast.Title>
        </Toast.Root>
      {/each}
    {:else if listMode === 'custom-description'}
      {#each manager.toasts as t (t.id)}
        <Toast.Root toast={t} data-testid="root">
          <Toast.Description data-testid="description">{t.description}</Toast.Description>
        </Toast.Root>
      {/each}
    {:else if listMode === 'custom-type'}
      {#each manager.toasts as t (t.id)}
        <Toast.Root toast={t} data-testid="root">
          <Toast.Title data-testid="title">{t.title}</Toast.Title>
          <span>{t.type}</span>
        </Toast.Root>
      {/each}
    {:else if listMode === 'promise'}
      {#each manager.toasts as t (t.id)}
        <Toast.Root toast={t} data-testid="root">
          <Toast.Title data-testid="title">{t.title}</Toast.Title>
          <Toast.Description data-testid="description">{t.description}</Toast.Description>
          <Toast.Close aria-label="close-press" />
          <span>{t.type}</span>
        </Toast.Root>
      {/each}
    {:else if listMode === 'title-only'}
      {#each manager.toasts as t (t.id)}
        <Toast.Root toast={t} data-testid="root">
          <Toast.Title data-testid="title">{t.title}</Toast.Title>
        </Toast.Root>
      {/each}
    {:else}
      <ToastList />
    {/if}
  </Toast.Viewport>
{/if}
