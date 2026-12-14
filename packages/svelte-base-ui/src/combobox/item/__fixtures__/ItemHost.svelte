<script lang="ts">
  import { Combobox } from '../../index.js';
  import VirtualizedItemList from './VirtualizedItemList.svelte';

  let {
    mode = 'basic',
    defaultOpen = false,
    defaultValue,
    disabled = false,
    multiple = false,
    items,
    onItemClick,
    href,
  }: Record<string, any> = $props();

  const nonVirtItems = ['apple', 'banana', 'cherry'];
</script>

{#if mode === 'items-click'}
  <Combobox.Root {items} openOnInputClick>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry} onclick={onItemClick}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'prevent-click'}
  <Combobox.Root defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="one" onclick={onItemClick}>one</Combobox.Item>
            <Combobox.Item value="two">two</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'disabled-item'}
  <Combobox.Root defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="one">one</Combobox.Item>
            <Combobox.Item value="two" disabled>two</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'root-disabled'}
  <Combobox.Root defaultOpen disabled>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="one" onclick={onItemClick}>one</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'link'}
  <Combobox.Root defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="one">
              {#snippet render(props)}
                {#if href !== undefined}
                  <a {...props} {href} data-testid="link-item">one</a>
                {:else}
                  <a {...props} data-testid="link-item">one</a>
                {/if}
              {/snippet}
            </Combobox.Item>
            <Combobox.Item value="two">two</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'virtualized'}
  <Combobox.Root virtualized items={['one', 'two', 'three', 'four', 'five']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <VirtualizedItemList mode="all" />
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'virtualized-windowed'}
  <Combobox.Root virtualized items={['one', 'two', 'three', 'four', 'five']}>
    <Combobox.Input data-testid="input" />
    <VirtualizedItemList mode="probe" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <VirtualizedItemList mode="windowed" />
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'virtualized-missing'}
  <Combobox.Root virtualized items={['one']} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item>missing value</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'virtualized-explicit'}
  <Combobox.Root virtualized items={['one', 'two', 'three']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <VirtualizedItemList mode="explicit-index" />
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'keystroke-stability'}
  <Combobox.Root items={['apple', 'apricot', 'avocado']} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'non-virtualized-indexed'}
  <Combobox.Root items={nonVirtItems} defaultOpen autoHighlight>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#each nonVirtItems as entry, idx (entry)}
              <Combobox.Item value={entry} index={idx}>{entry}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'orphan'}
  <Combobox.Root defaultOpen>
    <Combobox.List>
      <Combobox.Item value="orphan" index={-1}>orphan</Combobox.Item>
    </Combobox.List>
  </Combobox.Root>
{:else}
  <Combobox.Root {defaultOpen} {defaultValue} {disabled} {multiple}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="one">one</Combobox.Item>
            <Combobox.Item value="two">two</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
