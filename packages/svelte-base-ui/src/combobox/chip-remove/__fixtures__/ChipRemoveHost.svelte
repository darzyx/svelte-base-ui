<script lang="ts">
  import { Combobox } from '../../index.js';

  let {
    mode = 'basic',
    disabled = false,
    readOnly = false,
    defaultOpen = false,
    defaultValue = ['apple', 'banana'],
    items,
    onValueChange,
    onChipClick,
    onChipKeyDown,
    onRemoveClick,
    nonNative = false,
  }: Record<string, any> = $props();
</script>

{#if mode === 'outside-chip'}
  <Combobox.Root multiple>
    <Combobox.Chips>
      <Combobox.ChipRemove />
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'keep-open'}
  <Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Chips>
      <Combobox.Chip>
        apple
        <Combobox.ChipRemove data-testid="remove" />
      </Combobox.Chip>
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'popup-input'}
  <Combobox.Root items={['apple', 'banana']} multiple defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each val as item (item)}
            <Combobox.Chip>
              {item}
              <Combobox.ChipRemove data-testid={`remove-${item}`} />
            </Combobox.Chip>
          {/each}
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
    <Combobox.Trigger>Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'highlight-other'}
  <Combobox.Root multiple defaultOpen defaultValue={['apple', 'banana']}>
    <Combobox.Input />
    <Combobox.Chips>
      <Combobox.Chip>
        apple
        <Combobox.ChipRemove data-testid="remove-apple">×</Combobox.ChipRemove>
      </Combobox.Chip>
      <Combobox.Chip>
        banana
        <Combobox.ChipRemove data-testid="remove-banana">×</Combobox.ChipRemove>
      </Combobox.Chip>
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple option</Combobox.Item>
            <Combobox.Item value="banana">banana option</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'highlight-filtered-out'}
  <Combobox.Root multiple defaultOpen defaultValue={['apple', 'banana']} items={['banana']}>
    <Combobox.Input />
    <Combobox.Chips>
      <Combobox.Chip>
        apple
        <Combobox.ChipRemove data-testid="remove-apple">×</Combobox.ChipRemove>
      </Combobox.Chip>
      <Combobox.Chip>banana</Combobox.Chip>
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="banana">banana option</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'pointer-clear-highlight'}
  <Combobox.Root multiple defaultOpen defaultValue={['apple']}>
    <Combobox.Chips>
      <Combobox.Chip>
        apple
        <Combobox.ChipRemove data-testid="remove">×</Combobox.ChipRemove>
      </Combobox.Chip>
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple option</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'single-chip'}
  <Combobox.Root multiple {disabled} {readOnly} {defaultValue} {onValueChange}>
    <Combobox.Input data-testid="input" />
    <Combobox.Chips>
      <Combobox.Chip onclick={onChipClick} onkeydown={onChipKeyDown}>
        apple
        {#if nonNative}
          <Combobox.ChipRemove data-testid="remove" nativeButton={false}>
            {#snippet render(props)}
              <div {...props}>×</div>
            {/snippet}
          </Combobox.ChipRemove>
        {:else}
          <Combobox.ChipRemove data-testid="remove" onclick={onRemoveClick}>×</Combobox.ChipRemove>
        {/if}
      </Combobox.Chip>
    </Combobox.Chips>
  </Combobox.Root>
{:else}
  <Combobox.Root
    multiple
    {disabled}
    {readOnly}
    {defaultOpen}
    {defaultValue}
    {items}
    {onValueChange}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip-apple">
        apple
        <Combobox.ChipRemove data-testid="remove-apple">×</Combobox.ChipRemove>
      </Combobox.Chip>
      <Combobox.Chip data-testid="chip-banana">
        banana
        <Combobox.ChipRemove data-testid="remove-banana">×</Combobox.ChipRemove>
      </Combobox.Chip>
    </Combobox.Chips>
  </Combobox.Root>
{/if}
