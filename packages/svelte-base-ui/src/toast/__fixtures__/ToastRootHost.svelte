<script lang="ts">
  import { Toast } from '../index.js';
  import type { ToastManagerAddOptions, ToastObject, ToastSwipeDirection } from '../types.js';
  import ToastRootInner from './ToastRootInner.svelte';

  let {
    mode = 'default',
    swipeDirection = ['down', 'right'],
    toastOptions = {},
    toast = { id: 'test', title: 'Toast title', description: 'Toast description' },
  }: {
    mode?:
      | 'default'
      | 'dynamic-labels'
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
      | 'swipe'
      | 'touchmove-static'
      | 'swipe-ignore'
      | 'legacy-swipe-ignore';
    swipeDirection?: ToastSwipeDirection | Array<ToastSwipeDirection>;
    toastOptions?: Partial<ToastManagerAddOptions<any>>;
    toast?: ToastObject<any>;
  } = $props();

  let labelMode = $state<'fallback' | 'explicit' | 'none' | 'restored'>('fallback');
  const showLabels = $derived(labelMode !== 'none');
  const explicit = $derived(labelMode === 'explicit');
</script>

{#snippet explicitTitle()}Explicit title{/snippet}
{#snippet explicitDescription()}Explicit description{/snippet}

{#if mode === 'dynamic-labels'}
  <Toast.Provider>
    <button type="button" onclick={() => (labelMode = 'explicit')}>explicit</button>
    <button type="button" onclick={() => (labelMode = 'none')}>none</button>
    <button type="button" onclick={() => (labelMode = 'restored')}>restore</button>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="root">
        {#if showLabels}
          <Toast.Title data-testid="title" children={explicit ? explicitTitle : undefined} />
          <Toast.Description
            data-testid="description"
            children={explicit ? explicitDescription : undefined}
          />
        {/if}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'touchmove-static'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="toast-root" swipeDirection="up">
        <Toast.Title>{toast.title}</Toast.Title>
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'swipe-ignore'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="toast-root" swipeDirection="up">
        <div data-base-ui-swipe-ignore="" data-testid="ignore-target">Ignore swipe</div>
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'legacy-swipe-ignore'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="toast-root" swipeDirection="up">
        <div data-swipe-ignore="" data-testid="ignore-target">Ignore swipe</div>
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else}
  <Toast.Provider>
    <ToastRootInner {mode} {swipeDirection} {toastOptions} />
  </Toast.Provider>
{/if}
