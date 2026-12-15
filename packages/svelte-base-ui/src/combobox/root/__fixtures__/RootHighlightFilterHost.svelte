<script lang="ts">
  import { Combobox } from '../../index.js';
  import { Dialog } from '../../../dialog/index.js';
  import RootIndexProbes from './RootIndexProbes.svelte';

  let {
    mode = 'async-items',
    dataProp = 'items',
    items,
    open: openProp,
    defaultOpen = false,
    defaultValue,
    multiple = false,
    autoHighlight = true,
    openOnInputClick = true,
    inline: _inline = false,
    limit = -1,
    clearInput = false,
    results = [],
    filter,
    onOpenChange,
    onValueChange,
    onInputValueChange,
    onItemHighlighted,
  }: Record<string, any> = $props();

  let filteredQuery = $state('');
  const manuallyFiltered = $derived(
    ['apple', 'banana', 'blackberry', 'blueberry'].filter((f) => f.includes(filteredQuery)),
  );

  let controlledInput = $state('');

  // Dialog pattern states
  let dialogOpen = $state(false);
  let dialogMultiOpen = $state(true);
  let dialogSingleOpen = $state(true);
  const dialogFruits = ['Apple', 'Apricot', 'Banana', 'Grape', 'Orange'];
  const asyncFruits = ['apple', 'banana', 'cherry'];
  let asyncLoading = $state(true);
  let asyncDialogVal = $state<string | null>(null);

  $effect(() => {
    if (mode === 'dialog-async-enabled') {
      const t = setTimeout(() => {
        asyncLoading = false;
      }, 0);
      return () => clearTimeout(t);
    }
    return undefined;
  });

  $effect.pre(() => {
    if (mode === 'dialog-single') {
      dialogSingleOpen = defaultOpen;
    } else if (mode === 'dialog-multiple') {
      dialogMultiOpen = defaultOpen;
    }
  });

  const dialogSingleInputId = $props.id();
</script>

{#if mode === 'async-items'}
  {#if openProp !== undefined}
    <Combobox.Root
      items={dataProp === 'items' ? (items ?? []) : undefined}
      filteredItems={dataProp === 'filteredItems' ? (items ?? []) : undefined}
      bind:open={() => openProp, () => {}}
      {autoHighlight}
      filter={null}
      {onOpenChange}
      {onValueChange}
      {onItemHighlighted}
    >
      <Combobox.Input />
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.Empty>No matches</Combobox.Empty>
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
      items={dataProp === 'items' ? (items ?? []) : undefined}
      filteredItems={dataProp === 'filteredItems' ? (items ?? []) : undefined}
      {autoHighlight}
      filter={null}
      {onOpenChange}
      {onValueChange}
      {onItemHighlighted}
    >
      <Combobox.Input />
      <Combobox.Trigger data-testid="trigger" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.Empty>No matches</Combobox.Empty>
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
{:else if mode === 'async-children'}
  <Combobox.Root autoHighlight>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#each results as entry (entry)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'async-manually-filtered'}
  <Combobox.Root
    autoHighlight
    onInputValueChange={(q: string) => {
      filteredQuery = q;
    }}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#each manuallyFiltered as fruit (fruit)}
              <Combobox.Item value={fruit}>{fruit}</Combobox.Item>
            {/each}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'async-controlled-clear'}
  <Combobox.Root
    items={items ?? []}
    autoHighlight
    filter={null}
    bind:inputValue={() => (clearInput ? '' : controlledInput), () => {}}
    onInputValueChange={(val: string) => {
      controlledInput = val;
    }}
    {onValueChange}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.Empty>No matches</Combobox.Empty>
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autohighlight-basic'}
  <Combobox.Root
    items={items ?? ['apple', 'banana', 'cherry']}
    {defaultValue}
    {defaultOpen}
    {multiple}
    {autoHighlight}
    {openOnInputClick}
    {onItemHighlighted}
    {onValueChange}
    {onOpenChange}
    {onInputValueChange}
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
{:else if mode === 'autohighlight-static'}
  <Combobox.Root
    {autoHighlight}
    {defaultValue}
    {openOnInputClick}
    {onInputValueChange}
    {onOpenChange}
    {onValueChange}
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="alpha">alpha</Combobox.Item>
            <Combobox.Item value="alphabet">alphabet</Combobox.Item>
            <Combobox.Item value="beta">beta</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autohighlight-grid-space'}
  <Combobox.Root autoHighlight grid {onValueChange}>
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Row>
              <Combobox.Item value="new-york">new york</Combobox.Item>
              <Combobox.Item value="new-jersey">new jersey</Combobox.Item>
            </Combobox.Row>
            <Combobox.Row>
              <Combobox.Item value="old-town">old town</Combobox.Item>
              <Combobox.Item value="other">other</Combobox.Item>
            </Combobox.Row>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autohighlight-canceled-input'}
  <Combobox.Root
    defaultValue="apple"
    openOnInputClick={false}
    {onInputValueChange}
    {onOpenChange}
    {onValueChange}
  >
    <Combobox.Input />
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
{:else if mode === 'autohighlight-chips-clear'}
  <Combobox.Root
    items={['apple', 'banana', 'cherry']}
    multiple
    autoHighlight
    defaultOpen
    defaultValue={['apple']}
  >
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: string[])}
          {#each val as entry (entry)}
            <Combobox.Chip>
              {entry}
              <Combobox.ChipRemove aria-label={`Remove ${entry}`} />
            </Combobox.Chip>
          {/each}
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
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
{:else if mode === 'autohighlight-objects-multiple'}
  <Combobox.Root {items} multiple {defaultValue}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: { id: string; value: string })}
              <Combobox.Item value={entry}>{entry.value}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'autohighlight-objects-chips'}
  <Combobox.Root {items} multiple {defaultValue}>
    <Combobox.Chips>
      <Combobox.Value>
        {#snippet children(val: Array<{ id: string; value: string }>)}
          {#each val as entry (entry.id)}
            <Combobox.Chip aria-label={entry.value}>
              {entry.value}
              <Combobox.ChipRemove aria-label={`Remove ${entry.value}`} />
            </Combobox.Chip>
          {/each}
          <Combobox.Input data-testid="input" />
        {/snippet}
      </Combobox.Value>
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry: { id: string; value: string })}
              <Combobox.Item value={entry}>{entry.value}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'highlight-with-clear'}
  <Combobox.Root items={['apple', 'apricot', 'banana']} {onItemHighlighted}>
    <Combobox.Input data-testid="input" />
    <Combobox.Clear data-testid="clear" keepMounted />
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
{:else if mode === 'restore-popup-items'}
  <Combobox.Root
    items={items ?? ['apple', 'banana', 'cherry']}
    defaultValue={defaultValue ?? 'cherry'}
    itemToStringLabel={Array.isArray(defaultValue) ? (it: number[]) => it.join('-') : undefined}
  >
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup aria-label="Select item">
          <Combobox.Input aria-label="Search" />
          <Combobox.List>
            {#snippet item(entry: any)}
              <Combobox.Item value={entry}>
                {Array.isArray(entry) ? entry.join('-') : entry}
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'restore-popup-static'}
  <Combobox.Root defaultValue="cherry">
    <Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup aria-label="Select item">
          <Combobox.Input aria-label="Search" />
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
            <Combobox.Item value="cherry">cherry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'open-controlled'}
  <Combobox.Root bind:open={() => openProp, () => {}} {onOpenChange}>
    <Combobox.Input />
    <Combobox.Trigger>Open</Combobox.Trigger>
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
{:else if mode === 'open-inline-controlled'}
  <Combobox.Root items={['Apple', 'Apricot', 'Banana', 'Grape', 'Orange']} open inline>
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(entry: string)}
        <Combobox.Item value={entry}>{entry}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'open-popup-ignored-close'}
  <Combobox.Root
    items={['Apple', 'Apricot', 'Banana', 'Grape', 'Orange']}
    bind:open={() => true, () => {}}
    {onOpenChange}
  >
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
{:else if mode === 'on-open-change'}
  <Combobox.Root {onOpenChange}>
    <Combobox.Input />
    <Combobox.Trigger>Open</Combobox.Trigger>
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
{:else if mode === 'limit-flat'}
  <Combobox.Root {items} {limit} {defaultValue} {defaultOpen}>
    <Combobox.Input data-testid="input" />
    <RootIndexProbes which="selected" />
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
{:else if mode === 'limit-grouped'}
  <Combobox.Root {items} {filter} {limit} defaultOpen>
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
{:else if mode === 'limit-no-items'}
  <Combobox.Root limit={2} defaultOpen>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            <Combobox.Item value="apple">apple</Combobox.Item>
            <Combobox.Item value="banana">banana</Combobox.Item>
            <Combobox.Item value="cherry">cherry</Combobox.Item>
            <Combobox.Item value="date">date</Combobox.Item>
            <Combobox.Item value="elderberry">elderberry</Combobox.Item>
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'dialog-keep-mounted'}
  <Combobox.Root
    inline
    {multiple}
    items={['Apple', 'Banana']}
    bind:open={dialogOpen}
    {onItemHighlighted}
    onValueChange={(val: any) => {
      onValueChange?.(val);
      dialogOpen = false;
    }}
  >
    <Dialog.Root bind:open={dialogOpen}>
      <Dialog.Trigger>Choose fruit</Dialog.Trigger>
      <Dialog.Portal keepMounted>
        <Dialog.Popup
          aria-label="Fruit chooser"
          style={dialogOpen
            ? 'opacity: 1; transition: opacity 50ms'
            : 'opacity: 0; transition: opacity 50ms'}
        >
          <Combobox.Input />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Combobox.Root>
{:else if mode === 'dialog-unbound'}
  <Combobox.Root inline items={['Apple', 'Banana', 'Cherry']}>
    <Dialog.Root>
      <Dialog.Trigger>Choose fruit</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup aria-label="Fruit chooser">
          <Combobox.Input />
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Combobox.Root>
{:else if mode === 'dialog-async-enabled'}
  <Dialog.Root open>
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Popup>
        <form>
          <label for="name">Name</label>
          <input id="name" disabled={asyncLoading} />

          <label for="fruit">Fruit</label>
          <Combobox.Root items={asyncFruits} bind:value={asyncDialogVal} disabled={asyncLoading}>
            <Combobox.Input id="fruit" placeholder="Select fruit..." />
            <Combobox.Trigger aria-label="Open" />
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

          <button type="button">Cancel</button>
          <button type="submit" disabled={asyncLoading}>Save</button>
        </form>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
{:else if mode === 'dialog-multiple'}
  <Combobox.Root multiple items={dialogFruits} inline>
    <Dialog.Root bind:open={dialogMultiOpen}>
      <Dialog.Trigger>Trigger</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup aria-label="Fruit chooser">
          <Combobox.Chips>
            <Combobox.Input data-testid="dialog-input" />
            <Combobox.List>
              {#snippet item(entry: string)}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Chips>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Combobox.Root>
{:else if mode === 'dialog-single'}
  <Combobox.Root items={dialogFruits} bind:open={dialogSingleOpen} inline>
    <Dialog.Root bind:open={dialogSingleOpen}>
      <Dialog.Trigger data-testid="dialog-trigger">
        <Combobox.Value>
          {#snippet children(val: string | null)}
            {val == null ? 'Select a fruit' : val}
          {/snippet}
        </Combobox.Value>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup aria-label="Fruit chooser">
          <div>
            <label for={dialogSingleInputId}>Fruit</label>
            <Combobox.Input
              id={dialogSingleInputId}
              data-testid="dialog-input"
              placeholder="e.g. Apple"
            />
          </div>
          <Combobox.List>
            {#snippet item(entry: string)}
              <Combobox.Item value={entry}>{entry}</Combobox.Item>
            {/snippet}
          </Combobox.List>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  </Combobox.Root>
{/if}
