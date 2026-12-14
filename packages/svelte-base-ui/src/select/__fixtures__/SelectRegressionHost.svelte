<script lang="ts">
  import { Select } from '../index.js';
  import { Field } from '../../field/index.js';

  interface OptionItem {
    value: string;
    label: string;
  }

  let {
    mode = 'required-form',
    readOnly = false,
    onValidate,
    onValueChange,
    rawItems,
  }: {
    mode?:
      | 'required-form'
      | 'object-value'
      | 'strict-equality-objects'
      | 'optional-empty-multiple'
      | 'readonly'
      | 'field-blur';
    readOnly?: boolean;
    onValidate?: (val: unknown) => string | null;
    onValueChange?: (val: any, details: any) => void;
    rawItems?: OptionItem[];
  } = $props();

  const items: OptionItem[] = [
    { value: 'cat', label: 'Cat' },
    { value: 'dog', label: 'Dog' },
    { value: 'bird', label: 'Bird' },
  ];

  let selectedObj = $state<OptionItem | null>(items[0]!);
  let selectedStr = $state<string | null>(null);
</script>

{#if mode === 'required-form'}
  <form data-testid="form">
    <Select.Root name="pet" required bind:value={selectedStr}>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Pick a pet" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={true} data-testid="positioner">
          <Select.Popup data-testid="popup">
            <Select.Item value="cat" data-testid="opt-cat">Cat</Select.Item>
            <Select.Item value="dog" data-testid="opt-dog">Dog</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </form>
{:else if mode === 'object-value'}
  <form data-testid="form">
    <Select.Root name="pet" bind:value={selectedObj}>
      <Select.Trigger data-testid="trigger">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner data-testid="positioner">
          <Select.Popup data-testid="popup">
            {#each items as item (item.value)}
              <Select.Item value={item} label={item.label} data-testid={`opt-${item.value}`}>
                {item.label}
              </Select.Item>
            {/each}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </form>
{:else if mode === 'strict-equality-objects'}
  <Select.Root
    multiple
    defaultValue={[(rawItems ?? items)[0]!]}
    isItemEqualToValue={(a, b) => a === b}
    {onValueChange}
  >
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false} data-testid="positioner">
        <Select.Popup data-testid="popup">
          {#each rawItems ?? items as item (item.value)}
            <Select.Item value={item} label={item.label} data-testid={`opt-${item.value}`}>
              {item.label}
            </Select.Item>
          {/each}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'optional-empty-multiple'}
  <form data-testid="form">
    <Select.Root name="pets" multiple defaultValue={[]}>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Pick" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.Item value="cat" data-testid="opt-cat">Cat</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  </form>
{:else if mode === 'readonly'}
  <Select.Root defaultValue="cat" {readOnly} items={{ cat: 'Cat', dog: 'Dog' }}>
    <Select.Trigger data-testid="trigger">
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup data-testid="popup">
          <Select.Item value="cat" data-testid="opt-cat">Cat</Select.Item>
          <Select.Item value="dog" data-testid="opt-dog">Dog</Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{:else if mode === 'field-blur'}
  <Field.Root validationMode="onBlur" validate={onValidate}>
    <Field.Label>Pet</Field.Label>
    <Select.Root name="pet" bind:value={selectedStr}>
      <Select.Trigger data-testid="trigger">
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup data-testid="popup">
            <Select.Item value="cat" data-testid="opt-cat">Cat</Select.Item>
            <Select.Item value="dog" data-testid="opt-dog">Dog</Select.Item>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
    <Field.Error data-testid="field-error" />
  </Field.Root>
{/if}
