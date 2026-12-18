<script lang="ts">
  import { Toast } from '../index.js';
  import type { ToastManager } from '../createToastManager.js';
  import ToastList from './ToastList.svelte';
  import ToastIdList from './ToastIdList.svelte';
  import ToastAddButton from './ToastAddButton.svelte';

  let {
    mode,
    manager,
    otherManager,
    timeout,
    limit,
  }: {
    mode:
      | 'f6-redirect-inside'
      | 'f6-close-on-focus'
      | 'f6-prevent-keydown'
      | 'two-providers'
      | 'two-providers-page-after'
      | 'portal-manager'
      | 'empty-with-page'
      | 'manager-origin-other'
      | 'redirect-focus-outside'
      | 'close-on-focus-single'
      | 'id-list'
      | 'id-list-with-origin'
      | 'manager-origin';
    manager?: ToastManager<any>;
    otherManager?: ToastManager<any>;
    timeout?: number;
    limit?: number;
  } = $props();

  let originEl = $state<HTMLButtonElement | null>(null);
</script>

{#if mode === 'f6-redirect-inside'}
  <button type="button">origin</button>
  <button type="button">other</button>
  <Toast.Provider toastManager={manager} {timeout}>
    <Toast.Viewport
      onfocus={(event) => {
        if (event.target === event.currentTarget) {
          (event.currentTarget as HTMLElement)
            .querySelector<HTMLElement>('[data-testid="root"]')
            ?.focus();
        }
      }}
    >
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
  <Toast.Provider toastManager={otherManager} {timeout}>
    <Toast.Viewport>
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'f6-close-on-focus'}
  <button type="button">origin</button>
  <Toast.Provider toastManager={manager} {timeout}>
    <Toast.Viewport data-testid="viewport" onfocus={() => manager?.close()}>
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
  <Toast.Provider toastManager={otherManager} {timeout}>
    <Toast.Viewport>
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'f6-prevent-keydown'}
  <Toast.Provider {timeout}>
    <Toast.Viewport data-testid="viewport" onkeydown={(event) => event.preventDefault()}>
      <ToastList />
    </Toast.Viewport>
    <ToastAddButton />
  </Toast.Provider>
{:else if mode === 'two-providers'}
  <button type="button">origin</button>
  <Toast.Provider toastManager={manager} {timeout}>
    <Toast.Viewport data-testid="first-viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
  <Toast.Provider toastManager={otherManager} {timeout}>
    <Toast.Viewport data-testid="second-viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'two-providers-page-after'}
  <Toast.Provider toastManager={manager} {timeout}>
    <Toast.Viewport data-testid="first-viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
  <Toast.Provider toastManager={otherManager} {timeout}>
    <Toast.Viewport data-testid="second-viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
  <button type="button">page</button>
{:else if mode === 'portal-manager'}
  <Toast.Provider toastManager={manager} {timeout} {limit}>
    <Toast.Portal>
      <Toast.Viewport data-testid="viewport">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
{:else if mode === 'empty-with-page'}
  <button type="button">page</button>
  <Toast.Provider toastManager={manager} {timeout}>
    <Toast.Viewport data-testid="viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'manager-origin-other'}
  <Toast.Provider toastManager={manager} {timeout}>
    <button type="button">origin</button>
    <button type="button">other</button>
    <Toast.Viewport data-testid="viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'redirect-focus-outside'}
  <Toast.Provider toastManager={manager} {timeout}>
    <button bind:this={originEl} type="button">origin</button>
    <Toast.Viewport data-testid="viewport" onfocus={() => originEl?.focus()}>
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'close-on-focus-single'}
  <Toast.Provider toastManager={manager} {timeout}>
    <button type="button">origin</button>
    <Toast.Viewport data-testid="viewport" onfocus={() => manager?.close()}>
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'id-list'}
  <Toast.Provider toastManager={manager} {timeout} {limit}>
    <Toast.Viewport data-testid="viewport">
      <ToastIdList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'id-list-with-origin'}
  <Toast.Provider toastManager={manager} {timeout} {limit}>
    <button type="button">origin</button>
    <Toast.Viewport data-testid="viewport">
      <ToastIdList />
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'manager-origin'}
  <Toast.Provider toastManager={manager} {timeout} {limit}>
    <button type="button">origin</button>
    <Toast.Viewport data-testid="viewport">
      <ToastList />
    </Toast.Viewport>
  </Toast.Provider>
{/if}
