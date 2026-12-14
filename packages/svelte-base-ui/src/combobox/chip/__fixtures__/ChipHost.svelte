<script lang="ts">
  import { Combobox } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  let {
    mode = 'basic',
    disabled = false,
    readOnly = false,
    defaultOpen = false,
    defaultValue = ['apple', 'banana'],
    onValueChange,
    chips = ['apple', 'banana'],
    withInput = true,
    withPortal = false,
    inputInsideChips = false,
    sliceCount,
  }: Record<string, any> = $props();

  let open = $state(true);
</script>

{#if mode === 'conditional-input'}
  <Combobox.Root multiple defaultValue={['apple']} bind:open>
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip">apple</Combobox.Chip>
      {#if open}
        <Combobox.Input />
      {/if}
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'from-value'}
  <Combobox.Root multiple {defaultValue}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each sliceCount !== undefined ? val.slice(0, sliceCount) : val as item (item)}
            <Combobox.Chip data-testid={`chip-${item}`}>{item}</Combobox.Chip>
          {/each}
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
  </Combobox.Root>
{:else if mode === 'rtl'}
  <DirectionProvider direction="rtl">
    <Combobox.Root multiple defaultValue={['apple', 'banana']}>
      <Combobox.Chips>
        <Combobox.Chip data-testid="chip-apple">apple</Combobox.Chip>
        <Combobox.Chip data-testid="chip-banana">banana</Combobox.Chip>
        <Combobox.Input data-testid="input" />
      </Combobox.Chips>
    </Combobox.Root>
  </DirectionProvider>
{:else}
  <Combobox.Root
    multiple
    {disabled}
    {readOnly}
    {defaultOpen}
    {defaultValue}
    {onValueChange}
  >
    {#if withInput && !inputInsideChips}
      <Combobox.Input data-testid="input" />
    {/if}
    {#if withPortal}
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="a">a</Combobox.Item>
              <Combobox.Item value="b">b</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    {/if}
    <Combobox.Chips>
      {#each chips as chip (chip)}
        <Combobox.Chip data-testid={chips.length === 1 ? 'chip' : `chip-${chip}`}>
          {chip}
        </Combobox.Chip>
      {/each}
      {#if withInput && inputInsideChips}
        <Combobox.Input data-testid="input" />
      {/if}
    </Combobox.Chips>
  </Combobox.Root>
{/if}
