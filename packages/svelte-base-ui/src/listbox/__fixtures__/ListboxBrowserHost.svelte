<script lang="ts">
  import { ListboxPreview as Listbox } from '../index.js';
  import type {
    ListboxRootChangeEventDetails,
    ListboxRootHighlightEventDetails,
  } from '../types.js';

  let {
    mode = 'groupLabel',
    names = ['a', 'b', 'c', 'd'],
    keyPrefix = '',
    onItemHighlighted = undefined,
    onValueChange = undefined,
  }: {
    mode?:
      | 'groupLabel'
      | 'scrollableDisabled'
      | 'scrollArrow'
      | 'scrollPress'
      | 'closedShadow'
      | 'textSelection'
      | 'screenReaderPress';
    names?: string[];
    keyPrefix?: string;
    onItemHighlighted?: (value: any, details: ListboxRootHighlightEventDetails) => void;
    onValueChange?: (value: any, details: ListboxRootChangeEventDetails) => void;
  } = $props();

  const fortyItems = Array.from({ length: 40 }, (_, index) => `item ${index}`);
</script>

{#if mode === 'groupLabel'}
  <Listbox.Root {onItemHighlighted}>
    <Listbox.List>
      <Listbox.Group>
        <Listbox.GroupLabel>Fruits</Listbox.GroupLabel>
        <Listbox.Item value="apple">Apple</Listbox.Item>
        <Listbox.Item value="banana">Banana</Listbox.Item>
      </Listbox.Group>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'scrollableDisabled'}
  <div>
    <input aria-label="Before" />
    <Listbox.Root disabled>
      <Listbox.List style={{ height: '20px', overflow: 'auto' }}>
        <Listbox.Item value="a" style={{ height: '20px' }}>a</Listbox.Item>
        <Listbox.Item value="b" style={{ height: '20px' }}>b</Listbox.Item>
      </Listbox.List>
    </Listbox.Root>
    <input aria-label="After" />
  </div>
{:else if mode === 'scrollArrow' || mode === 'scrollPress'}
  <Listbox.Root defaultValue="item 0">
    <Listbox.List style={{ height: '100px', overflow: 'auto' }}>
      {#each fortyItems as name (name)}
        <Listbox.Item value={name} style={{ height: '20px' }}>{name}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'closedShadow'}
  <Listbox.Root>
    <Listbox.List>
      {#each names as name (keyPrefix + name)}
        <Listbox.Item value={name}>{name}</Listbox.Item>
      {/each}
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'textSelection'}
  <Listbox.Root multiple {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">Apple</Listbox.Item>
      <Listbox.Item value="b">Banana</Listbox.Item>
      <Listbox.Item value="c">Cherry</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{:else if mode === 'screenReaderPress'}
  <Listbox.Root multiple="opt-in" defaultValue={['a']} {onValueChange}>
    <Listbox.List>
      <Listbox.Item value="a">Apple</Listbox.Item>
      <Listbox.Item value="b">Banana</Listbox.Item>
    </Listbox.List>
  </Listbox.Root>
{/if}
