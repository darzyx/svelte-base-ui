<script lang="ts">
  import { Select } from '../../select/index.js';
  import { Combobox } from '../../combobox/index.js';
  import { Autocomplete } from '../../autocomplete/index.js';

  let {
    mode = 'select-single',
  }: {
    mode?:
      | 'select-single'
      | 'select-multiple'
      | 'combobox-single'
      | 'combobox-multiple'
      | 'autocomplete';
  } = $props();

  let selectVal = $state<string | null>('apple');
  let selectMulti = $state<string[]>(['apple']);

  const fruits = ['Apple', 'Banana', 'Cherry', 'Date'];
  let comboVal = $state<string | null>(null);
  let comboMulti = $state<string[]>(['Apple']);

  const suggestions = ['Svelte 5', 'TypeScript', 'Playwright', 'Floating UI'];
  let autoVal = $state('');
</script>

{#if mode === 'select-single'}
  <Select.Root
    bind:value={selectVal}
    name="fruit"
    items={{ apple: 'Apple', banana: 'Banana', cherry: 'Cherry' }}
  >
    <Select.Label data-testid="select-label">Fruit</Select.Label>
    <Select.Trigger data-testid="select-trigger">
      <Select.Value data-testid="select-value" placeholder="Pick one" />
      <Select.Icon />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner sideOffset={4}>
        <Select.Popup data-testid="select-popup">
          <Select.List data-testid="select-list">
            <Select.Item data-testid="opt-apple" value="apple">
              <Select.ItemText>Apple</Select.ItemText>
              <Select.ItemIndicator>✓</Select.ItemIndicator>
            </Select.Item>
            <Select.Item data-testid="opt-banana" value="banana">
              <Select.ItemText>Banana</Select.ItemText>
              <Select.ItemIndicator>✓</Select.ItemIndicator>
            </Select.Item>
            <Select.Item data-testid="opt-disabled" value="disabled" disabled>
              <Select.ItemText>Disabled</Select.ItemText>
            </Select.Item>
            <Select.Item data-testid="opt-cherry" value="cherry">
              <Select.ItemText>Cherry</Select.ItemText>
              <Select.ItemIndicator>✓</Select.ItemIndicator>
            </Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <span data-testid="select-bound">{selectVal ?? 'none'}</span>
{:else if mode === 'select-multiple'}
  <Select.Root multiple bind:value={selectMulti}>
    <Select.Trigger data-testid="ms-trigger">
      <Select.Value data-testid="ms-value" placeholder="Pick fruits" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.List>
            <Select.Item data-testid="ms-apple" value="apple">
              <Select.ItemText>Apple</Select.ItemText>
            </Select.Item>
            <Select.Item data-testid="ms-banana" value="banana">
              <Select.ItemText>Banana</Select.ItemText>
            </Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
  <span data-testid="ms-bound">{selectMulti.join(',')}</span>
{:else if mode === 'combobox-single'}
  <Combobox.Root items={fruits} bind:value={comboVal} name="combo-fruit">
    <Combobox.Label data-testid="cb-label">Fruit</Combobox.Label>
    <Combobox.InputGroup>
      <Combobox.Input data-testid="cb-input" placeholder="Search…" />
      <Combobox.Clear data-testid="cb-clear" />
      <Combobox.Trigger data-testid="cb-trigger">
        <Combobox.Icon />
      </Combobox.Trigger>
    </Combobox.InputGroup>
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4}>
        <Combobox.Popup data-testid="cb-popup">
          <Combobox.Empty data-testid="cb-empty">No matches</Combobox.Empty>
          <Combobox.List data-testid="cb-list">
            {#snippet item(entry)}
              <Combobox.Item data-testid={`cb-item-${entry.toLowerCase()}`} value={entry}>
                <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
                {entry}
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <span data-testid="cb-bound">{comboVal ?? 'none'}</span>
{:else if mode === 'combobox-multiple'}
  <Combobox.Root items={fruits} multiple bind:value={comboMulti}>
    <Combobox.Chips data-testid="cbm-chips">
      {#each comboMulti as val (val)}
        <Combobox.Chip data-testid={`chip-${val.toLowerCase()}`} value={val}>
          {val}
          <Combobox.ChipRemove data-testid={`chip-rm-${val.toLowerCase()}`} />
        </Combobox.Chip>
      {/each}
      <Combobox.Input data-testid="cbm-input" placeholder="Add…" />
    </Combobox.Chips>
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup>
          <Combobox.List>
            {#snippet item(entry)}
              <Combobox.Item data-testid={`cbm-item-${entry.toLowerCase()}`} value={entry}>
                {entry}
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <span data-testid="cbm-bound">{comboMulti.join(',')}</span>
{:else if mode === 'autocomplete'}
  <Autocomplete.Root items={suggestions} bind:value={autoVal}>
    <Autocomplete.Input data-testid="ac-input" placeholder="Type anything…" />
    <Autocomplete.Clear data-testid="ac-clear" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup data-testid="ac-popup">
          <Autocomplete.Empty data-testid="ac-empty">No suggestions</Autocomplete.Empty>
          <Autocomplete.List>
            {#snippet item(entry)}
              <Autocomplete.Item
                data-testid={`ac-item-${entry.toLowerCase().replace(/\s+/g, '-')}`}
                value={entry}
              >
                {entry}
              </Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
  <span data-testid="ac-bound">{autoVal}</span>
{/if}
