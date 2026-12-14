<script lang="ts">
  import { Combobox } from '../../index.js';
  import VirtualizedUserItems from './VirtualizedUserItems.svelte';

  let {
    mode = 'basic',
    items,
    filteredItems,
    value = $bindable(),
    defaultValue,
    defaultOpen = false,
    open = $bindable(),
    inline = false,
    multiple = false,
    virtualized = false,
    locale,
    name,
    limit,
    placeholder,
    filter,
    isItemEqualToValue,
    itemToStringLabel,
    itemToStringValue,
    onValueChange,
    onItemHighlighted,
    withPortal = false,
    withValue = false,
    withTrigger = false,
    withList = true,
    richApi = false,
    explicitItems,
    valueRenderFn,
    useFilterValue,
    resultsA,
    sharedItems,
    onLoadAssignment,
    onSaveAssignee,
  }: Record<string, any> = $props();

  const hookFilter = $derived(
    useFilterValue !== undefined ? Combobox.useFilter({ value: useFilterValue }).contains : undefined,
  );
  const resolvedFilter = $derived(filter !== undefined ? filter : hookFilter);

  // For async API assignment scenario
  let assignment = $state<{ users: any[]; assigneeId: string | null } | undefined>(undefined);
  $effect(() => {
    if (mode !== 'async-api' || !onLoadAssignment) return;
    let cancelled = false;
    void onLoadAssignment().then((res: any) => {
      if (!cancelled) assignment = res;
    });
    return () => {
      cancelled = true;
    };
  });
  const asyncItems = $derived(
    mode === 'async-api'
      ? Combobox.createItems(assignment?.users, {
          getValue: (u: any) => u.id,
          getLabel: (u: any) => u.name,
        })
      : undefined,
  );

  // For cleared API results scenario
  let clearedResults = $state<any[] | undefined>(undefined);
  let clearedAssigneeId = $state<string | null>(null);
  $effect(() => {
    if (mode === 'cleared-api' && explicitItems) {
      clearedResults = explicitItems;
    }
  });
  const clearedApiItems = $derived(
    mode === 'cleared-api'
      ? Combobox.createItems(clearedResults, {
          getValue: (u: any) => u.id,
          getLabel: (u: any) => u.name,
        })
      : undefined,
  );
</script>

{#if mode === 'async-api'}
  <Combobox.Root
    items={asyncItems}
    value={assignment?.assigneeId ?? null}
    onValueChange={(assigneeId) => {
      if (assignment) assignment = { ...assignment, assigneeId };
      onSaveAssignee?.(assigneeId);
    }}
    defaultOpen
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(user: any)}
              <Combobox.Item value={user.id}>
                <strong>{user.name}</strong>
                <span>{user.role}</span>
                <span>{user.email}</span>
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'cleared-api'}
  <Combobox.Root
    items={clearedApiItems}
    value={clearedAssigneeId}
    onValueChange={(nextId) => {
      clearedAssigneeId = nextId;
      clearedResults = undefined;
    }}
    defaultOpen
  >
    <Combobox.Input />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(user: any)}
              <Combobox.Item value={user.id}>{user.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'shared-roots'}
  <Combobox.Root items={sharedItems} filteredItems={resultsA} value="user-1">
    <Combobox.Input data-testid="input-a" />
  </Combobox.Root>
  <Combobox.Root
    items={sharedItems}
    filteredItems={[{ id: 'user-1', name: 'Alicia' }]}
    value="user-1"
  >
    <Combobox.Input data-testid="input-b" />
  </Combobox.Root>
{:else if mode === 'grouped'}
  <Combobox.Root
    {items}
    {filteredItems}
    {defaultValue}
    {defaultOpen}
    filter={resolvedFilter}
    {limit}
    {onValueChange}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      {#snippet item(group: any)}
        <Combobox.Group items={group.items}>
          {#if group.value}
            <Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
          {/if}
          <Combobox.Collection>
            {#snippet item(user: any)}
              <Combobox.Item value={user.id}>{user.name}</Combobox.Item>
            {/snippet}
          </Combobox.Collection>
        </Combobox.Group>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'virtualized-external'}
  <Combobox.Root
    {items}
    virtualized
    defaultOpen
    {onValueChange}
    {onItemHighlighted}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.List>
      <VirtualizedUserItems />
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'trigger-typeahead'}
  <Combobox.Root {items}>
    <Combobox.Trigger data-testid="trigger">
      <Combobox.Value />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(user: any)}
              <Combobox.Item value={user.id}>{user.name}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'null-sentinel'}
  <Combobox.Root {items}>
    <span data-testid="placeholder">
      <Combobox.Value placeholder="Choose an option" />
    </span>
    <span data-testid="value">
      <Combobox.Value />
    </span>
  </Combobox.Root>
{:else if mode === 'primitives'}
  <Combobox.Root {items} {defaultValue} {name} defaultOpen>
    <Combobox.Input data-testid="input" />
    <span data-testid="value">
      <Combobox.Value placeholder="Pick one" />
    </span>
    <Combobox.List>
      {#snippet item(entry: any)}
        <Combobox.Item value={entry.value}>{entry.label}</Combobox.Item>
      {/snippet}
    </Combobox.List>
  </Combobox.Root>
{:else if mode === 'invalid-items'}
  <Combobox.Root items={items} />
{:else}
  <Combobox.Root
    {items}
    {filteredItems}
    bind:value
    {defaultValue}
    {defaultOpen}
    bind:open
    {inline}
    {multiple}
    {virtualized}
    {locale}
    {name}
    {limit}
    filter={resolvedFilter}
    {isItemEqualToValue}
    {itemToStringLabel}
    {itemToStringValue}
    {onValueChange}
    {onItemHighlighted}
  >
    <Combobox.Input data-testid="input" />
    {#if withTrigger}
      <Combobox.Trigger>Open</Combobox.Trigger>
    {/if}
    {#if withValue}
      <span data-testid="value">
        {#if valueRenderFn}
          <Combobox.Value>
            {#snippet children(val: any)}
              {valueRenderFn(val)}
            {/snippet}
          </Combobox.Value>
        {:else}
          <Combobox.Value {placeholder} />
        {/if}
      </span>
    {/if}
    {#if withPortal}
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(entry: any)}
                {#if entry != null}
                  <Combobox.Item value={typeof entry === 'string' ? entry : entry.id}>
                    {typeof entry === 'string' ? entry : entry.name}
                  </Combobox.Item>
                {/if}
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    {:else if withList}
      {#if explicitItems}
        <Combobox.List>
          {#each explicitItems as user (user.id)}
            <Combobox.Item value={user.id}>{user.name}</Combobox.Item>
          {/each}
        </Combobox.List>
      {:else}
        <Combobox.List>
          {#snippet item(entry: any)}
            {#if entry != null}
              {#if richApi}
                <Combobox.Item value={entry.id}>
                  <strong>{entry.name}</strong>
                  <span>{entry.department}</span>
                </Combobox.Item>
              {:else if typeof entry === 'string'}
                <Combobox.Item value={entry}>{entry}</Combobox.Item>
              {:else}
                <Combobox.Item
                  value={isItemEqualToValue ? entry.name.toLowerCase() : entry.id}
                >
                  {entry.name}
                </Combobox.Item>
              {/if}
            {/if}
          {/snippet}
        </Combobox.List>
      {/if}
    {/if}
  </Combobox.Root>
{/if}
