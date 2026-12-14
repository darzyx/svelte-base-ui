<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Combobox } from '../index.js';

  let {
    mode = 'root',
    children,
  }: {
    mode?:
      | 'root'
      | 'root-open'
      | 'root-value'
      | 'root-portal'
      | 'root-positioner'
      | 'root-popup'
      | 'root-group'
      | 'root-item'
      | 'root-chips'
      | 'root-chip'
      | 'root-label';
    children?: Snippet;
  } = $props();
</script>

{#if mode === 'root'}
  <Combobox.Root>{@render children?.()}</Combobox.Root>
{:else if mode === 'root-open'}
  <Combobox.Root open>{@render children?.()}</Combobox.Root>
{:else if mode === 'root-value'}
  <Combobox.Root defaultValue="a">
    <Combobox.Input />
    {@render children?.()}
  </Combobox.Root>
{:else if mode === 'root-portal'}
  <Combobox.Root defaultOpen>
    <Combobox.Portal>{@render children?.()}</Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'root-positioner'}
  <Combobox.Root defaultOpen>
    <Combobox.Portal>
      <Combobox.Positioner>{@render children?.()}</Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'root-popup'}
  <Combobox.Root defaultOpen>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          {@render children?.()}
          <Combobox.List />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'root-group'}
  <Combobox.Root open>
    <Combobox.Group>{@render children?.()}</Combobox.Group>
  </Combobox.Root>
{:else if mode === 'root-item'}
  <Combobox.Root>
    <Combobox.Item value="a">{@render children?.()}</Combobox.Item>
  </Combobox.Root>
{:else if mode === 'root-chips'}
  <Combobox.Root multiple>
    <Combobox.Chips>{@render children?.()}</Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'root-chip'}
  <Combobox.Root multiple>
    <Combobox.Chips>
      <Combobox.Chip>{@render children?.()}</Combobox.Chip>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'root-label'}
  <Combobox.Root>
    {@render children?.()}
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
