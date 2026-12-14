<script lang="ts">
  import { untrack } from 'svelte';
  import { Toast, useToastManager } from '../index.js';
  import type { ToastManagerAddOptions, ToastSwipeDirection } from '../types.js';
  import ToastList from './ToastList.svelte';
  import ToastAddButton from './ToastAddButton.svelte';

  let {
    mode = 'default',
    swipeDirection = ['down', 'right'],
    toastOptions = {},
  }: {
    mode?:
      | 'default'
      | 'portaled-escape'
      | 'drag'
      | 'recreated-single'
      | 'recreated-multi'
      | 'mutate-height'
      | 'readd-ending'
      | 'remount'
      | 'readd-stacking'
      | 'readd-swipe'
      | 'index-key-swipe'
      | 'index-key-focus'
      | 'swipe';
    swipeDirection?: ToastSwipeDirection | Array<ToastSwipeDirection>;
    toastOptions?: Partial<ToastManagerAddOptions<any>>;
  } = $props();

  const manager = useToastManager();

  // For mutate-height
  let resizableId = $state<string | null>(null);
  let addedResizable = false;
  $effect(() => {
    if (mode === 'mutate-height' && !addedResizable) {
      addedResizable = true;
      untrack(() => {
        resizableId = manager.add({
          id: 'resizable-toast',
          title: 'Loading',
          description: 'Short',
          timeout: 0,
        });
      });
    }
  });

  // For remount
  let showToasts = $state(true);
  let longTitle = $state(false);
</script>

{#snippet longTitleSnippet()}This title is much longer than before{/snippet}

{#if mode === 'portaled-escape'}
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid="root">
        <Toast.Title>{toastItem.title}</Toast.Title>
        <Toast.Portal>
          <button type="button" data-testid="portaled">portaled</button>
        </Toast.Portal>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <ToastAddButton />
{:else if mode === 'drag'}
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid="toast-root">
        <Toast.Content data-testid="toast-content">
          <Toast.Title>{toastItem.title}</Toast.Title>
          <Toast.Description>{toastItem.description}</Toast.Description>
        </Toast.Content>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <button type="button" onclick={() => manager.add({ title: 'T', description: 'D' })}>
    add toast
  </button>
{:else if mode === 'recreated-single'}
  {@const transformed = manager.toasts.map((t) => ({ ...t }))}
  <Toast.Viewport>
    {#each transformed as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid="toast-root">
        <Toast.Title>{toastItem.title}</Toast.Title>
        <Toast.Description>{toastItem.description}</Toast.Description>
        <Toast.Close data-testid="toast-close">Close</Toast.Close>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <button
    type="button"
    onclick={() =>
      manager.add({
        id: 'test-toast',
        title: 'Test Title',
        description: 'Test Description',
      })}
  >
    add toast
  </button>
{:else if mode === 'recreated-multi'}
  {@const transformed = manager.toasts.map((t) => ({ ...t }))}
  <Toast.Viewport>
    {#each transformed as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid={`toast-${toastItem.id}`}>
        <Toast.Title>{toastItem.title}</Toast.Title>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <button
    type="button"
    onclick={() => {
      manager.add({ title: 'Toast 1' });
      manager.add({ title: 'Toast 2' });
      manager.add({ title: 'Toast 3' });
    }}
  >
    add toasts
  </button>
{:else if mode === 'mutate-height'}
  <div>
    <button
      type="button"
      onclick={() => {
        if (!resizableId) return;
        manager.update(resizableId, {
          title: 'Success',
          description: 'This content is longer than before and should cause the height to increase',
        });
      }}
    >
      update
    </button>
    <Toast.Viewport>
      {#each manager.toasts as toastItem (toastItem.id)}
        <Toast.Root toast={toastItem} data-testid="toast-root" style="width: 30px;">
          <Toast.Content>
            <Toast.Title>{toastItem.title}</Toast.Title>
            <Toast.Description>{toastItem.description}</Toast.Description>
          </Toast.Content>
        </Toast.Root>
      {/each}
    </Toast.Viewport>
  </div>
{:else if mode === 'readd-ending'}
  <style>
    [data-testid='toast-root'] {
      opacity: 1;
      transition: opacity 10s;
    }
    [data-testid='toast-root'][data-ending-style] {
      opacity: 0;
    }
  </style>
  <button type="button" onclick={() => manager.add({ id: 'save', title: 'Saved', timeout: 0 })}>
    add
  </button>
  <button type="button" onclick={() => manager.close('save')}>close</button>
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid="toast-root">
        <Toast.Title />
      </Toast.Root>
    {/each}
  </Toast.Viewport>
{:else if mode === 'remount'}
  <button type="button" onclick={() => manager.add({ id: 'save', title: 'Saved', timeout: 0 })}>
    add
  </button>
  <button type="button" onclick={() => (showToasts = false)}>hide</button>
  <button
    type="button"
    onclick={() => {
      longTitle = true;
      showToasts = true;
    }}
  >
    show
  </button>
  <Toast.Viewport>
    {#if showToasts}
      {#each manager.toasts as toastItem (toastItem.id)}
        <Toast.Root toast={toastItem} data-testid="toast-root" style="width: 30px;">
          <Toast.Title children={longTitle ? longTitleSnippet : undefined} />
        </Toast.Root>
      {/each}
    {/if}
  </Toast.Viewport>
{:else if mode === 'readd-stacking'}
  <style>
    [data-testid^='toast-'] {
      opacity: 1;
      transition: opacity 10s;
    }
    [data-testid^='toast-'][data-ending-style] {
      opacity: 0;
    }
  </style>
  <button type="button" onclick={() => manager.add({ id: 't1', title: 'One', timeout: 0 })}>
    add-1
  </button>
  <button type="button" onclick={() => manager.add({ id: 't2', title: 'Two', timeout: 0 })}>
    add-2
  </button>
  <button type="button" onclick={() => manager.close('t1')}>close-1</button>
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid={`toast-${toastItem.id}`}>
        <Toast.Content data-testid={`content-${toastItem.id}`}>
          <Toast.Title />
        </Toast.Content>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
{:else if mode === 'readd-swipe'}
  <style>
    [data-testid='toast-root'] {
      opacity: 1;
      transition: opacity 10s;
    }
    [data-testid='toast-root'][data-ending-style] {
      opacity: 0;
    }
  </style>
  <button type="button" onclick={() => manager.add({ id: 'save', title: 'Saved', timeout: 0 })}>
    add
  </button>
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid="toast-root" swipeDirection="right">
        <Toast.Title />
      </Toast.Root>
    {/each}
  </Toast.Viewport>
{:else if mode === 'index-key-swipe'}
  <style>
    [data-testid^='root-'] {
      opacity: 1;
      transition: opacity 10s;
    }
    [data-testid^='root-'][data-ending-style] {
      opacity: 0;
    }
  </style>
  <button type="button" onclick={() => manager.add({ title: 'Saved', timeout: 0 })}>add</button>
  <Toast.Viewport>
    {#each manager.toasts as toastItem, index (index)}
      <Toast.Root toast={toastItem} data-testid={`root-${index}`} swipeDirection="right">
        <Toast.Title />
      </Toast.Root>
    {/each}
  </Toast.Viewport>
{:else if mode === 'index-key-focus'}
  <style>
    [data-testid^='root-'] {
      opacity: 1;
      transition: opacity 10s;
    }
    [data-testid^='root-'][data-ending-style] {
      opacity: 0;
    }
  </style>
  <button type="button" onclick={() => manager.add({ title: 'Saved', timeout: 0 })}>add</button>
  <Toast.Viewport>
    {#each manager.toasts as toastItem, index (index)}
      <Toast.Root toast={toastItem} data-testid={`root-${index}`}>
        <Toast.Title />
      </Toast.Root>
    {/each}
  </Toast.Viewport>
{:else if mode === 'swipe'}
  <Toast.Viewport>
    {#each manager.toasts as toastItem (toastItem.id)}
      <Toast.Root toast={toastItem} data-testid="toast-root" {swipeDirection}>
        <Toast.Title>{toastItem.title}</Toast.Title>
        <Toast.Description>{toastItem.description}</Toast.Description>
      </Toast.Root>
    {/each}
  </Toast.Viewport>
  <button
    type="button"
    onclick={() =>
      manager.add({
        id: 'swipe-test-toast',
        title: 'Swipe Me',
        description: 'Swipe to dismiss',
        ...toastOptions,
      })}
  >
    add toast
  </button>
{:else}
  <Toast.Viewport>
    <ToastList />
  </Toast.Viewport>
  <ToastAddButton />
{/if}
