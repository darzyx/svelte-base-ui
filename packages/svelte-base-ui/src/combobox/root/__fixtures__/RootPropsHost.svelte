<script lang="ts">
  import { Combobox } from '../../index.js';
  import { DirectionProvider } from '../../../direction-provider/index.js';

  let {
    mode = 'id-outside',
    id,
    items,
    filteredItems: _filteredItems,
    filter: _filter,
    value: valueProp,
    defaultValue,
    inputValue: inputValueProp,
    defaultInputValue,
    open: _openProp,
    defaultOpen = false,
    multiple = false,
    disabled: _disabled = false,
    readOnly: _readOnly = false,
    required: _required = false,
    autoHighlight = false,
    openOnInputClick = true,
    inline: _inline = false,
    name,
    itemToStringLabel,
    itemToStringValue,
    onOpenChange,
    onValueChange,
    onInputValueChange,
    onItemHighlighted,
    onSubmit,
  }: Record<string, any> = $props();

  // State for no-force-mount test
  let withItemsVal = $state<string | null>(null);
  let withoutItemsVal = $state<string | null>(null);
  const fruitLabels: Record<string, string> = { apple: 'Apple', banana: 'Banana' };

  // State for remap selection test
  let remapVal = $state('Apple');

  // State for multilingual filter test
  type Movie = { id: number; english: string; romaji: string };
  const movies: Movie[] = [
    { id: 1, english: 'Spirited Away', romaji: 'Sen to Chihiro no Kamikakushi' },
    { id: 2, english: 'My Neighbor Totoro', romaji: 'Tonari no Totoro' },
    { id: 3, english: 'Princess Mononoke', romaji: 'Mononoke Hime' },
  ];
  let movieVal = $state<Movie | null>(null);
  const movieFilter = Combobox.useFilter({ value: () => movieVal });
  const stringifyMovie = (m: Movie | null) => (m ? `${m.english} ${m.romaji}` : '');

  // State for filteredItems reopen test
  type TestItem = { id: number; label: string; label2: string };
  const testItems: TestItem[] = [
    { id: 1, label: 'apple', label2: 'one' },
    { id: 2, label: 'orange', label2: 'two' },
    { id: 3, label: 'banana', label2: 'three' },
  ];
  let extSearch = $state('');
  let extObjVal = $state<TestItem | null>(null);
  const extFilter = Combobox.useFilter({ value: () => extObjVal });
  const extFiltered = $derived(
    testItems.filter((it) =>
      extFilter.contains(it, extSearch, (x: TestItem | null) =>
        x ? `${x.label} ${x.label2}` : '',
      ),
    ),
  );

  // State for filteredItems-only test
  let onlyFilteredVal = $state<string | null>(null);

  // State for reordering filteredItems test
  const reorderFruits = ['Apple', 'Banana', 'Zucchini'];
  let reorderInput = $state('');
  const reorderedFiltered = $derived(
    reorderInput.length > 0 ? [...reorderFruits].reverse() : reorderFruits,
  );
</script>

{#if mode === 'id-outside'}
  <Combobox.Root id={id ?? 'test-id'}>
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
{:else if mode === 'id-inside'}
  <Combobox.Root id={id ?? 'test-id'} defaultOpen>
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
            <Combobox.Item value="b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'disabled'}
  <Combobox.Root disabled {name}>
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a" data-testid="item-a">a</Combobox.Item>
            <Combobox.Item value="b" data-testid="item-b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'required-multiple'}
  <Combobox.Root multiple required name="languages" value={valueProp}>
    <Combobox.Input />
  </Combobox.Root>
{:else if mode === 'readonly'}
  <Combobox.Root
    readOnly
    {name}
    {defaultOpen}
    {onValueChange}
    {onInputValueChange}
    {onItemHighlighted}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a" data-testid="item-a">a</Combobox.Item>
            <Combobox.Item value="b" data-testid="item-b">b</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'readonly-form'}
  <form
    onsubmit={(event) => {
      event.preventDefault();
      onSubmit?.();
    }}
  >
    <Combobox.Root readOnly>
      <Combobox.Input data-testid="input" />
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
    <button type="submit">Submit</button>
  </form>
{:else if mode === 'item-to-string'}
  <Combobox.Root
    {items}
    {name}
    {multiple}
    {defaultValue}
    value={valueProp}
    {defaultOpen}
    {itemToStringLabel}
    {itemToStringValue}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: any)}
              <Combobox.Item value={entry}>{entry?.country ?? String(entry)}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'input-derivation'}
  <Combobox.Root
    {items}
    {multiple}
    {defaultValue}
    value={valueProp}
    {defaultInputValue}
    inputValue={inputValueProp}
    {itemToStringLabel}
    {onInputValueChange}
  >
    <Combobox.Input />
  </Combobox.Root>
{:else if mode === 'input-derivation-popup'}
  <Combobox.Root defaultOpen defaultValue="apple">
    <Combobox.Trigger>Trigger</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input />
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'sync-no-force-mount'}
  <div>
    <button
      type="button"
      onclick={() => {
        withItemsVal = 'banana';
        withoutItemsVal = 'banana';
      }}
    >
      Set
    </button>
    <Combobox.Root
      items={['apple', 'banana']}
      bind:value={withItemsVal}
      itemToStringLabel={(entry: string) => fruitLabels[entry] ?? entry}
    >
      <Combobox.Input data-testid="items-input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{fruitLabels[entry]}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <Combobox.Root
      bind:value={withoutItemsVal}
      itemToStringLabel={(entry: string) => fruitLabels[entry] ?? entry}
    >
      <Combobox.Input data-testid="plain-input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Item value="apple">Apple</Combobox.Item>
              <Combobox.Item value="banana">Banana</Combobox.Item>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </div>
{:else if mode === 'sync-locked-value'}
  <Combobox.Root
    items={items ?? ['apple']}
    bind:value={() => valueProp, () => {}}
    {itemToStringLabel}
    {onInputValueChange}
  >
    <Combobox.Input />
  </Combobox.Root>
{:else if mode === 'sync-remap'}
  <Combobox.Root
    items={['Apple', 'Banana', 'Cherry']}
    bind:value={() => remapVal, () => {}}
    onValueChange={(next: string | null) => {
      remapVal = next === 'Banana' ? 'Cherry' : (next ?? '');
    }}
    {onInputValueChange}
    defaultOpen
  >
    <Combobox.Input />
    <Combobox.List>
      {#snippet item(entry: string)}
        <Combobox.Item value={entry}>{entry}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'grid-2x3'}
  <Combobox.Root grid {onItemHighlighted} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Row>
              <Combobox.Item value="1">1</Combobox.Item>
              <Combobox.Item value="2">2</Combobox.Item>
              <Combobox.Item value="3">3</Combobox.Item>
            </Combobox.Row>
            <Combobox.Row>
              <Combobox.Item value="4">4</Combobox.Item>
              <Combobox.Item value="5">5</Combobox.Item>
              <Combobox.Item value="6">6</Combobox.Item>
            </Combobox.Row>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'grid-2x2'}
  <Combobox.Root grid {autoHighlight} {onItemHighlighted} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Row>
              <Combobox.Item value="1">1</Combobox.Item>
              <Combobox.Item value="2">2</Combobox.Item>
            </Combobox.Row>
            <Combobox.Row>
              <Combobox.Item value="3">3</Combobox.Item>
              <Combobox.Item value="4">4</Combobox.Item>
            </Combobox.Row>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'grid-1x2'}
  <Combobox.Root grid {autoHighlight} {onItemHighlighted} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Row>
              <Combobox.Item value="1">1</Combobox.Item>
              <Combobox.Item value="2">2</Combobox.Item>
            </Combobox.Row>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'grid-rtl'}
  <DirectionProvider direction="rtl">
    <Combobox.Root grid {onItemHighlighted} defaultOpen>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              <Combobox.Row>
                <Combobox.Item value="1">1</Combobox.Item>
                <Combobox.Item value="2">2</Combobox.Item>
                <Combobox.Item value="3">3</Combobox.Item>
              </Combobox.Row>
              <Combobox.Row>
                <Combobox.Item value="4">4</Combobox.Item>
                <Combobox.Item value="5">5</Combobox.Item>
                <Combobox.Item value="6">6</Combobox.Item>
              </Combobox.Row>
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </DirectionProvider>
{:else if mode === 'grid-uneven'}
  <Combobox.Root grid {onItemHighlighted} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Row>
              <Combobox.Item value="1">1</Combobox.Item>
              <Combobox.Item value="2">2</Combobox.Item>
              <Combobox.Item value="3">3</Combobox.Item>
            </Combobox.Row>
            <Combobox.Row>
              <Combobox.Item value="4">4</Combobox.Item>
              <Combobox.Item value="5">5</Combobox.Item>
            </Combobox.Row>
            <Combobox.Row>
              <Combobox.Item value="6">6</Combobox.Item>
              <Combobox.Item value="7">7</Combobox.Item>
              <Combobox.Item value="8">8</Combobox.Item>
              <Combobox.Item value="9">9</Combobox.Item>
              <Combobox.Item value="10">10</Combobox.Item>
            </Combobox.Row>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'grid-uneven-groups'}
  <Combobox.Root grid {onItemHighlighted} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Group>
              <Combobox.Row>
                <Combobox.Item value="1">1</Combobox.Item>
                <Combobox.Item value="2">2</Combobox.Item>
                <Combobox.Item value="3">3</Combobox.Item>
              </Combobox.Row>
            </Combobox.Group>
            <Combobox.Group>
              <Combobox.Row>
                <Combobox.Item value="4">4</Combobox.Item>
                <Combobox.Item value="5">5</Combobox.Item>
              </Combobox.Row>
            </Combobox.Group>
            <Combobox.Group>
              <Combobox.Row>
                <Combobox.Item value="6">6</Combobox.Item>
                <Combobox.Item value="7">7</Combobox.Item>
                <Combobox.Item value="8">8</Combobox.Item>
                <Combobox.Item value="9">9</Combobox.Item>
                <Combobox.Item value="10">10</Combobox.Item>
              </Combobox.Row>
            </Combobox.Group>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'grid-rowgroup'}
  <Combobox.Root grid defaultOpen>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Group>
              <Combobox.GroupLabel>Fruits</Combobox.GroupLabel>
              <Combobox.Row>
                <Combobox.Item value="1">1</Combobox.Item>
                <Combobox.Item value="2">2</Combobox.Item>
              </Combobox.Row>
            </Combobox.Group>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-outside'}
  <Combobox.Root
    {multiple}
    {defaultOpen}
    {onValueChange}
    {onOpenChange}
    {onInputValueChange}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="apricot">apricot</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-inside'}
  <Combobox.Root
    multiple
    {items}
    {defaultOpen}
    {onValueChange}
    {onOpenChange}
    {onInputValueChange}
  >
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          {#if items}
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          {:else}
            <Combobox.List>
              <Combobox.Item value="apple">apple</Combobox.Item>
              <Combobox.Item value="apricot">apricot</Combobox.Item>
              <Combobox.Item value="banana">banana</Combobox.Item>
            </Combobox.List>
          {/if}
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-inside-no-trigger'}
  <Combobox.Root multiple {items} defaultOpen {onInputValueChange} {onValueChange}>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Input data-testid="input" />
          {#if items}
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          {:else}
            <Combobox.List>
              <Combobox.Item value="apple">apple</Combobox.Item>
              <Combobox.Item value="apricot">apricot</Combobox.Item>
              <Combobox.Item value="banana">banana</Combobox.Item>
            </Combobox.List>
          {/if}
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-inline-cancel'}
  <Combobox.Root multiple inline open {onInputValueChange}>
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      <Combobox.Item value="apple">apple</Combobox.Item>
      <Combobox.Item value="apricot">apricot</Combobox.Item>
      <Combobox.Item value="banana">banana</Combobox.Item>
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'filter-custom'}
  <Combobox.Root
    items={['alpha', 'beta', 'alphabet', 'alpine']}
    filter={(item: any, q: string) => String(item).toLowerCase().startsWith(q)}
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
{:else if mode === 'filter-multilingual'}
  <Combobox.Root
    items={movies}
    bind:value={movieVal}
    filter={(item: Movie | null, q: string) =>
      item ? movieFilter.contains(item, q, stringifyMovie) : false}
    itemToStringLabel={(movie: Movie | null) => movie?.english ?? ''}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(movie: Movie)}
              <Combobox.Item value={movie}>{movie.english}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'filtered-items-reopen'}
  <Combobox.Root
    items={testItems}
    filteredItems={extFiltered}
    bind:inputValue={extSearch}
    bind:value={extObjVal}
    itemToStringLabel={(it: TestItem | null) => (it ? it.label || it.label2 : '')}
    isItemEqualToValue={(a: TestItem | null, b: TestItem | null) => a?.id === b?.id}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4}>
        <Combobox.Popup>
          <Combobox.Empty>No items found.</Combobox.Empty>
          <Combobox.List>
            {#snippet item(entry: TestItem)}
              <Combobox.Item value={entry}>
                <Combobox.ItemIndicator></Combobox.ItemIndicator>
                {entry.label}
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'filtered-items-only'}
  <Combobox.Root filteredItems={['Apple', 'Banana', 'Cherry']} bind:value={onlyFilteredVal}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4}>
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
{:else if mode === 'filtered-items-reorder'}
  <Combobox.Root
    autoHighlight
    filteredItems={reorderedFiltered}
    bind:inputValue={reorderInput}
    {onItemHighlighted}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4}>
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
{:else if mode === 'filtered-items-reordered-selected'}
  <Combobox.Root
    items={['Apple', 'Banana', 'Cherry']}
    filteredItems={['Cherry', 'Apple']}
    multiple
    defaultValue={['Apple']}
    {onItemHighlighted}
  >
    <Combobox.Input />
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
{:else if mode === 'filtered-items-grouped-empty'}
  {@const groups = [
    { value: 'Fruits', items: ['Apple', 'Banana'] },
    { value: 'Vegetables', items: ['Carrot'] },
  ]}
  <Combobox.Root items={groups} filteredItems={[]} defaultValue="Banana">
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(group: { value: string; items: string[] })}
              <Combobox.Group items={group.items}>
                <Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
                <Combobox.Collection>
                  {#snippet children(entry: string)}
                    <Combobox.Item value={entry}>{entry}</Combobox.Item>
                  {/snippet}
                </Combobox.Collection>
              </Combobox.Group>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'open-on-input-click'}
  <Combobox.Root {openOnInputClick}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="a">a</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{/if}
