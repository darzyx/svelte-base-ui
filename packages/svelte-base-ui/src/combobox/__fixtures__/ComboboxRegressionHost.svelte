<script lang="ts">
  import { Combobox } from '../index.js';
  import { Autocomplete } from '../../autocomplete/index.js';

  interface FruitItem {
    value: string;
    label: string;
  }

  let {
    mode = 'single',
    onInputValueChange,
    onValueChange,
    onOpenChange,
    externalValue = $bindable<string | null | undefined>(),
    rawObjectItems,
  }: {
    mode?:
      | 'single'
      | 'multiple-required'
      | 'multiple-objects'
      | 'locked-value'
      | 'object-value'
      | 'autocomplete'
      | 'autocomplete-cancel';
    onInputValueChange?: (val: string, details: any) => void;
    onValueChange?: (val: any, details: any) => void;
    onOpenChange?: (open: boolean, details: any) => void;
    externalValue?: string | null | undefined;
    rawObjectItems?: FruitItem[];
  } = $props();

  const items = ['Apple', 'Banana', 'Cherry'];
  const objectItems: FruitItem[] = [
    { value: 'ap', label: 'Apple' },
    { value: 'bn', label: 'Banana' },
  ];

  let multiVal = $state<string[]>(['Apple']);
  let objVal = $state<FruitItem | null>(objectItems[0]!);
  const lockedVal = 'Apple';
</script>

{#if mode === 'single'}
  <Combobox.Root
    {items}
    name="fruit"
    bind:value={externalValue}
    {onInputValueChange}
    {onOpenChange}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(val)}
              <Combobox.Item value={val} data-testid={`opt-${val}`}>{val}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
  <button type="button" data-testid="outside-btn">Outside</button>
{:else if mode === 'multiple-objects'}
  <Combobox.Root
    items={rawObjectItems ?? objectItems}
    multiple
    defaultValue={[(rawObjectItems ?? objectItems)[0]!]}
    isItemEqualToValue={(a, b) => a === b}
    {onValueChange}
  >
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(val)}
              <Combobox.Item value={val} data-testid={`opt-${val.value}`}>
                {val.label}
              </Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'locked-value'}
  <Combobox.Root {items} bind:value={() => lockedVal, () => {}}>
    <Combobox.Input data-testid="input" />
    <Combobox.Portal>
      <Combobox.Positioner>
        <Combobox.Popup data-testid="popup">
          <Combobox.List>
            {#snippet item(val)}
              <Combobox.Item value={val} data-testid={`opt-${val}`}>{val}</Combobox.Item>
            {/snippet}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>
{:else if mode === 'multiple-required'}
  <form data-testid="form">
    <Combobox.Root {items} multiple required name="fruits" bind:value={multiVal}>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(val)}
                <Combobox.Item value={val}>{val}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </form>
{:else if mode === 'object-value'}
  <form data-testid="form">
    <Combobox.Root items={objectItems} name="fruit" bind:value={objVal}>
      <Combobox.Input data-testid="input" />
      <Combobox.Portal>
        <Combobox.Positioner>
          <Combobox.Popup>
            <Combobox.List>
              {#snippet item(val)}
                <Combobox.Item value={val}>{val.label}</Combobox.Item>
              {/snippet}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  </form>
{:else if mode === 'autocomplete'}
  <form data-testid="form">
    <Autocomplete.Root {items} required name="search">
      <Autocomplete.Input data-testid="ac-input" />
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup data-testid="ac-popup">
            <Autocomplete.List>
              {#snippet item(val)}
                <Autocomplete.Item value={val} data-testid={`ac-opt-${val}`}>
                  {val}
                </Autocomplete.Item>
              {/snippet}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </form>
{:else if mode === 'autocomplete-cancel'}
  <Autocomplete.Root {items} defaultValue="Apple" {onValueChange}>
    <Autocomplete.Input data-testid="ac-input" />
    <Autocomplete.Portal>
      <Autocomplete.Positioner>
        <Autocomplete.Popup data-testid="ac-popup">
          <Autocomplete.List>
            {#snippet item(val)}
              <Autocomplete.Item value={val} data-testid={`ac-opt-${val}`}>{val}</Autocomplete.Item>
            {/snippet}
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  </Autocomplete.Root>
{/if}
