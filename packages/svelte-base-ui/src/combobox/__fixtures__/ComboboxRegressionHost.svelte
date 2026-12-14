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
    externalValue = $bindable<string | null | undefined>(),
  }: {
    mode?: 'single' | 'multiple-required' | 'object-value' | 'autocomplete';
    onInputValueChange?: (val: string, details: any) => void;
    externalValue?: string | null | undefined;
  } = $props();

  const items = ['Apple', 'Banana', 'Cherry'];
  const objectItems: FruitItem[] = [
    { value: 'ap', label: 'Apple' },
    { value: 'bn', label: 'Banana' },
  ];

  let multiVal = $state<string[]>(['Apple']);
  let objVal = $state<FruitItem | null>(objectItems[0]!);
</script>

{#if mode === 'single'}
  <Combobox.Root
    {items}
    name="fruit"
    bind:value={externalValue}
    {onInputValueChange}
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
                <Autocomplete.Item value={val} data-testid={`ac-opt-${val}`}>{val}</Autocomplete.Item>
              {/snippet}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  </form>
{/if}
