<script lang="ts">
  import { Combobox } from '../../index.js';
  import RootIndexProbes from './RootIndexProbes.svelte';

  let {
    mode = 'single-basic',
    items,
    defaultValue,
    value: valueProp,
    open: openProp,
    defaultOpen = false,
    multiple: _multiple = false,
    autoHighlight = false,
    disabled = false,
    readOnly = false,
    name,
    keepMounted = false,
    withTrigger = false,
    onOpenChange,
    onValueChange,
    onInputValueChange,
    onItemHighlighted,
    replaceApple = false,
    hideApple = false,
  }: Record<string, any> = $props();

  // State for async-items mode
  let asyncItems = $state(['Apple', 'Banana', 'Cherry']);
  let asyncSelected = $state<string | null>(null);

  // State for absent-selected-query-clear mode
  let controlledInput = $state('');
  let includeSelected = $state(true);
  const absentVisibleItems = $derived(
    controlledInput
      ? ['apple']
      : includeSelected
        ? ['apple', 'banana', 'cherry']
        : ['apple', 'cherry'],
  );

  // State for external controlled value modes
  let extSingleValue = $state<string | null>('banana');
  let extMultiValue = $state<string[]>(['apple', 'banana']);
  let extMultiOne = $state<string[]>(['apple']);
  let refusedValue = $state<string[]>(['apple']);
  let forceTick = $state(0);

  const objApple = { id: 1, label: 'apple' };
  const objBanana = { id: 2, label: 'banana' };
  const objCherry = { id: 3, label: 'cherry' };
  const recreatedObjValue = $derived.by(() => {
    void forceTick;
    return { id: 2, label: 'banana' };
  });
</script>

{#if mode === 'single-basic'}
  {#if openProp !== undefined}
    <Combobox.Root
      items={items ?? ['apple', 'banana', 'cherry']}
      {defaultValue}
      bind:open={() => openProp, () => {}}
      {autoHighlight}
      {name}
      {onOpenChange}
      {onValueChange}
      {onInputValueChange}
      {onItemHighlighted}
    >
      <Combobox.Input data-testid="input" />
      {#if withTrigger}
        <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      {/if}
      <RootIndexProbes which="both" />
      <Combobox.Portal {keepMounted}>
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
  {:else if valueProp !== undefined}
    <Combobox.Root
      items={items ?? ['apple', 'banana', 'cherry']}
      bind:value={() => valueProp, () => {}}
      {defaultOpen}
      {autoHighlight}
      {name}
      {onOpenChange}
      {onValueChange}
      {onInputValueChange}
      {onItemHighlighted}
    >
      <Combobox.Input data-testid="input" />
      {#if withTrigger}
        <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      {/if}
      <RootIndexProbes which="both" />
      <Combobox.Portal {keepMounted}>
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
  {:else}
    <Combobox.Root
      items={items ?? ['apple', 'banana', 'cherry']}
      {defaultValue}
      {defaultOpen}
      {autoHighlight}
      {name}
      {onOpenChange}
      {onValueChange}
      {onInputValueChange}
      {onItemHighlighted}
    >
      <Combobox.Input data-testid="input" />
      {#if withTrigger}
        <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      {/if}
      <RootIndexProbes which="both" />
      <Combobox.Portal {keepMounted}>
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
  {/if}
{:else if mode === 'async-items'}
  <Combobox.Root
    items={asyncItems}
    onValueChange={(val: string | null) => {
      asyncSelected = val;
    }}
    onOpenChangeComplete={(isOpen: boolean) => {
      if (!isOpen && asyncSelected) {
        asyncItems = [asyncSelected];
      }
    }}
  >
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
{:else if mode === 'single-popup-input'}
  <Combobox.Root
    items={items ?? ['apple', 'banana', 'cherry']}
    {defaultValue}
    {autoHighlight}
    {onItemHighlighted}
  >
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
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
{:else if mode === 'absent-selected-query-clear'}
  <Combobox.Root
    inputValue={controlledInput}
    onInputValueChange={(val: string) => {
      controlledInput = val;
    }}
    defaultValue="banana"
    defaultOpen
    autoHighlight
    {onItemHighlighted}
  >
    <RootIndexProbes which="active" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <button type="button" onclick={() => (includeSelected = false)}>
            Remove selected item
          </button>
          <Combobox.List>
            {#each absentVisibleItems as entry (entry)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'external-single-no-items'}
  <div>
    <Combobox.Root
      value={extSingleValue}
      onValueChange={(v: string | null) => {
        extSingleValue = v;
      }}
      {onItemHighlighted}
    >
      <Combobox.Input data-testid="input" />
      <RootIndexProbes which="selected" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="apple">apple</Combobox.Item>
              <Combobox.Item value="banana">banana</Combobox.Item>
              <Combobox.Item value="cherry">cherry</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <button type="button" data-testid="external-clear" onclick={() => (extSingleValue = null)}>
      Clear
    </button>
    <button
      type="button"
      data-testid="external-unmatched"
      onclick={() => (extSingleValue = 'dragonfruit')}
    >
      Set unmatched
    </button>
    <button type="button" data-testid="external-cherry" onclick={() => (extSingleValue = 'cherry')}>
      Set cherry
    </button>
  </div>
{:else if mode === 'keep-mounted-no-items'}
  <Combobox.Root defaultValue="banana">
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
    <Combobox.Portal keepMounted>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
            <Combobox.Item value="cherry">cherry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'recreated-object-no-items'}
  <div>
    <Combobox.Root
      value={recreatedObjValue}
      isItemEqualToValue={(a: any, b: any) => a.id === b.id}
      {onItemHighlighted}
      itemToStringLabel={(v: any) => v.label}
    >
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value={objApple}>apple</Combobox.Item>
              <Combobox.Item value={objBanana}>banana</Combobox.Item>
              <Combobox.Item value={objCherry}>cherry</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <button type="button" data-testid="force" onclick={() => (forceTick += 1)}>force</button>
  </div>
{:else if mode === 'multiple-inline'}
  <Combobox.Root multiple {onValueChange}>
    <Combobox.Input />
    <Combobox.List>
      <Combobox.Item value="a">a</Combobox.Item>
      <Combobox.Item value="b">b</Combobox.Item>
      <Combobox.Item value="c">c</Combobox.Item>
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'multiple-popup'}
  <Combobox.Root
    items={items ?? ['apple', 'banana', 'cherry']}
    multiple
    defaultValue={defaultValue ?? ['apple', 'banana']}
    {onItemHighlighted}
  >
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <RootIndexProbes which="active" />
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
{:else if mode === 'multiple-individual-items'}
  <Combobox.Root multiple defaultValue={['banana', 'apple', 'cherry']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#each ['apple', 'banana', 'cherry'] as entry (entry)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-grouped-anchor'}
  <Combobox.Root multiple defaultValue={['spinach', 'plum']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Group>
              <Combobox.GroupLabel>Vegetables</Combobox.GroupLabel>
              <Combobox.Item value="artichoke">artichoke</Combobox.Item>
              <Combobox.Item value="spinach">spinach</Combobox.Item>
            </Combobox.Group>
            <Combobox.Group>
              <Combobox.GroupLabel>Fruits</Combobox.GroupLabel>
              <Combobox.Item value="apple">apple</Combobox.Item>
              <Combobox.Item value="plum">plum</Combobox.Item>
            </Combobox.Group>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-refused-controlled'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    multiple
    bind:value={() => refusedValue, () => {}}
    onValueChange={() => {}}
  >
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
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
{:else if mode === 'multiple-anchor-value-change'}
  <Combobox.Root multiple defaultValue={['apple', 'cherry']}>
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
    <Combobox.Portal keepMounted>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value={replaceApple ? 'date' : 'apple'}>
              {replaceApple ? 'date' : 'apple'}
            </Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
            <Combobox.Item value="cherry">cherry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-anchor-item-removed'}
  {@const visible = hideApple ? ['banana', 'cherry'] : ['apple', 'banana', 'cherry']}
  <Combobox.Root multiple defaultValue={['apple', 'cherry']}>
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
    <Combobox.Portal keepMounted>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#each visible as entry (entry)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-outside-clear-restore'}
  <Combobox.Root items={['apple', 'banana', 'cherry']} multiple defaultValue={['apple', 'banana']}>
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
{:else if mode === 'multiple-clear-all-open'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    multiple
    value={extMultiValue}
    onValueChange={(v: string[]) => (extMultiValue = v)}
  >
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
    <button type="button" data-testid="clear" onclick={() => (extMultiValue = [])}>Clear</button>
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
{:else if mode === 'multiple-resync-external'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    multiple
    value={extMultiOne}
    onValueChange={(v: string[]) => (extMultiOne = v)}
  >
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
    <button type="button" data-testid="set-external" onclick={() => (extMultiOne = ['cherry'])}>
      Set external
    </button>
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
{:else if mode === 'multiple-external-clear-no-items'}
  <Combobox.Root
    multiple
    value={extMultiValue}
    onValueChange={(v: string[]) => (extMultiValue = v)}
  >
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
    <button type="button" data-testid="external-clear" onclick={() => (extMultiValue = [])}>
      Clear
    </button>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#each ['apple', 'banana', 'cherry'] as entry (entry)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-hidden-inputs'}
  <Combobox.Root multiple value={['a', 'b', 'c']} name="languages">
    <Combobox.Input />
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
  </Combobox.Root>
{:else if mode === 'multiple-disabled-form'}
  <form data-testid="form">
    <Combobox.Root multiple disabled name="x" defaultValue={['a']}>
      <Combobox.Input />
    </Combobox.Root>
  </form>
{:else if mode === 'multiple-chips-state'}
  <Combobox.Root multiple {disabled} {readOnly} defaultValue={['a', 'b']}>
    <Combobox.Input data-testid="input" />
    <Combobox.Chips>
      <Combobox.Chip data-testid="chip-a">
        <Combobox.ChipRemove data-testid="remove-a" />
      </Combobox.Chip>
      <Combobox.Chip data-testid="chip-b">
        <Combobox.ChipRemove data-testid="remove-b" />
      </Combobox.Chip>
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
            <Combobox.Item value="c">c</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
