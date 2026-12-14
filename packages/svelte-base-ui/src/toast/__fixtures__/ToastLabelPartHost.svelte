<script lang="ts">
  import { Toast } from '../index.js';
  import type { ToastManagerAddOptions, ToastObject } from '../types.js';
  import ToastList from './ToastList.svelte';
  import ToastAddButton from './ToastAddButton.svelte';

  let {
    part,
    mode,
    toast = { id: 'test' },
    addOptions,
    parts = 'old',
  }: {
    part: 'title' | 'description';
    mode:
      | 'outside-root'
      | 'manager'
      | 'zero-child'
      | 'render-wires-id'
      | 'render-with-content'
      | 'render-empty'
      | 'clear-content'
      | 'two-parts';
    toast?: ToastObject<any>;
    addOptions?: ToastManagerAddOptions<any>;
    parts?: 'old' | 'both' | 'new';
  } = $props();

  let content = $state<string | null>('Toast content');
</script>

{#snippet zeroSnippet()}0{/snippet}
{#snippet contentSnippet()}{content}{/snippet}

{#if mode === 'outside-root'}
  <Toast.Provider>
    <Toast.Viewport>
      {#if part === 'title'}
        <Toast.Title />
      {:else}
        <Toast.Description />
      {/if}
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'manager'}
  <Toast.Provider>
    <Toast.Viewport>
      <ToastList />
    </Toast.Viewport>
    <ToastAddButton options={addOptions} />
  </Toast.Provider>
{:else if mode === 'zero-child'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="root">
        {#if part === 'title'}
          <Toast.Title children={zeroSnippet} />
        {:else}
          <Toast.Description children={zeroSnippet} />
        {/if}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'render-wires-id'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="root">
        {#if part === 'title'}
          <Toast.Title>
            {#snippet render(props)}
              <div {...props}>render prop content</div>
            {/snippet}
          </Toast.Title>
        {:else}
          <Toast.Description>
            {#snippet render(props)}
              <div {...props}>render prop content</div>
            {/snippet}
          </Toast.Description>
        {/if}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'render-with-content'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="root">
        {#if part === 'title'}
          <Toast.Title>
            {#snippet render(props)}
              <div {...props}>{toast.title}</div>
            {/snippet}
          </Toast.Title>
        {:else}
          <Toast.Description>
            {#snippet render(props)}
              <div {...props}>{toast.description}</div>
            {/snippet}
          </Toast.Description>
        {/if}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'render-empty'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root {toast} data-testid="root">
        {#if part === 'title'}
          <Toast.Title>
            {#snippet render(props)}
              <div data-testid="part-render" {...props}></div>
            {/snippet}
          </Toast.Title>
        {:else}
          <Toast.Description>
            {#snippet render(props)}
              <div data-testid="part-render" {...props}></div>
            {/snippet}
          </Toast.Description>
        {/if}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{:else if mode === 'clear-content'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root toast={{ id: 'test' }} data-testid="root">
        {#if part === 'title'}
          <Toast.Title id="part" children={content ? contentSnippet : undefined} />
        {:else}
          <Toast.Description id="part" children={content ? contentSnippet : undefined} />
        {/if}
      </Toast.Root>
    </Toast.Viewport>
    <button type="button" onclick={() => (content = null)}>clear</button>
  </Toast.Provider>
{:else if mode === 'two-parts'}
  <Toast.Provider>
    <Toast.Viewport>
      <Toast.Root toast={{ id: 'test' }} data-testid="root">
        {#if parts !== 'new'}
          {#if part === 'title'}
            <Toast.Title id="old-part">Old</Toast.Title>
          {:else}
            <Toast.Description id="old-part">Old</Toast.Description>
          {/if}
        {/if}
        {#if parts !== 'old'}
          {#if part === 'title'}
            <Toast.Title id="new-part">New</Toast.Title>
          {:else}
            <Toast.Description id="new-part">New</Toast.Description>
          {/if}
        {/if}
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Provider>
{/if}
