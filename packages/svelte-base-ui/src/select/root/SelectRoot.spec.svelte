<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import {
    Select,
    type SelectClearState,
    type SelectFilterProviderChangeEventDetails,
    type SelectInputState,
    type SelectPopupState,
    type SelectPositionerState,
    type SelectRootHighlightEventDetails,
    type SelectRootProps,
  } from '../index.js';
  import { mergeProps } from '../../merge-props/index.js';

  const objectItems = [
    { value: 'a', label: 'apple' },
    { value: 'b', label: 'banana' },
    { value: 'c', label: 'cherry' },
  ];

  const objectItemsReadonly = [
    { value: 'a', label: 'apple' },
    { value: 'b', label: 'banana' },
    { value: 'c', label: 'cherry' },
  ] as const;

  const groupedItemsReadonly = [
    {
      heading: 'Fruits',
      items: [
        { value: 'a', label: 'apple' },
        { value: 'b', label: 'banana' },
      ],
    },
  ] as const;

  type Obj = { code: string };
  const objectValueItems: Array<{ value: Obj; label: string }> = [
    { value: { code: 'a' }, label: 'apple' },
    { value: { code: 'b' }, label: 'banana' },
  ];

  let dynamicMultiple = $state(false);

  let nonNullableStringValue = $state('a');
  const setNonNullableStringValue = (v: string) => {
    nonNullableStringValue = v;
  };

  let nullableStringValue = $state<string | null>('a');
  const setNullableStringValue = (v: string | null) => {
    nullableStringValue = v;
  };

  let arrayValue = $state<string[]>([]);
  const setArrayValue = (v: string[]) => {
    arrayValue = v;
  };
  const readonlyValue: readonly string[] = $derived(arrayValue);
  const tupleValue = ['javascript', 'typescript'] as const;

  // Prop-level @ts-expect-error checks for `multiple` vs `defaultValue`
  const _invalidMultipleSingleDefaultValue: SelectRootProps<string, true> = {
    multiple: true,
    // @ts-expect-error - string is not assignable to readonly string[] | null when multiple is true
    defaultValue: 'javascript',
    onValueChange: (value) => {
      value.pop();
    },
  };
  void _invalidMultipleSingleDefaultValue;

  const _invalidSingleMultipleDefaultValue: SelectRootProps<string, false> = {
    multiple: false,
    // @ts-expect-error - string[] is not assignable to string | null when multiple is false
    defaultValue: ['javascript', 'typescript'],
    onValueChange: (value) => {
      // @ts-expect-error - value is string | null, not array
      value.pop();
    },
  };
  void _invalidSingleMultipleDefaultValue;

  mergeProps<SelectRootProps<any>>(
    {
      value: '',
    },
    {},
  );

  // Wrapper generic forwarding check (upstream: `Multiple extends boolean | undefined = false`)
  export function checkWrapperProps<Value, Multiple extends boolean | undefined = false>(
    props: SelectRootProps<Value, Multiple>,
  ): SelectRootProps<Value, Multiple> {
    return props;
  }

  // Filterable select & v1.10.0 type checks
  let filterQuery = $state('');
  const selectFilter = Select.useFilter({ sensitivity: 'base' });
  expectType<boolean, ReturnType<typeof selectFilter.contains>>(
    selectFilter.contains('France', 'fr'),
  );
  const _checkPopupInstant = (state: SelectPopupState) => {
    expectType<'click' | 'dismiss' | undefined, typeof state.instant>(state.instant);
  };
  const _checkPositionerInstant = (state: SelectPositionerState) => {
    expectType<'click' | 'dismiss' | undefined, typeof state.instant>(state.instant);
  };
  void _checkPopupInstant;
  void _checkPositionerInstant;
</script>

<Select.Root items={groupedItemsReadonly} />

<Select.Root
  items={objectItemsReadonly}
  defaultValue="a"
  itemToStringLabel={(item) => {
    item.startsWith('a');
    return item;
  }}
  itemToStringValue={(item) => {
    item.startsWith('a');
    return item;
  }}
  onValueChange={(value) => {
    // @ts-expect-error
    value.startsWith('a');
  }}
/>

<Select.Root
  items={objectItems}
  defaultValue="a"
  itemToStringLabel={(item) => {
    item.startsWith('a');
    return item;
  }}
  itemToStringValue={(item) => {
    item.startsWith('a');
    return item;
  }}
  onValueChange={(value) => {
    // @ts-expect-error
    value.startsWith('a');
  }}
/>

<Select.Root
  items={objectItems}
  value="a"
  itemToStringLabel={(item) => {
    item.startsWith('a');
    return item;
  }}
  itemToStringValue={(item) => {
    item.startsWith('a');
    return item;
  }}
  onValueChange={(value) => {
    // @ts-expect-error - possibly null
    value.startsWith('a');
  }}
/>

<Select.Root
  items={objectValueItems}
  defaultValue={objectValueItems[0].value}
  itemToStringLabel={(item) => item.code}
  itemToStringValue={(item) => item.code}
  onValueChange={(value) => {
    // @ts-expect-error
    value.code;
  }}
/>

<Select.Root
  items={objectValueItems}
  value={objectValueItems[0].value}
  itemToStringLabel={(item) => item.code}
  itemToStringValue={(item) => item.code}
  onValueChange={(value) => {
    // @ts-expect-error - possibly null
    value.code;
  }}
/>

<Select.Root
  value="a"
  isItemEqualToValue={(item, value) => {
    expectType<string, typeof item>(item);
    expectType<string, typeof value>(value);
    item.toUpperCase();
    value?.toUpperCase();
    return item === value;
  }}
/>

<Select.Root
  value={objectValueItems[0]}
  isItemEqualToValue={(item, value) => {
    expectType<(typeof objectValueItems)[number], typeof item>(item);
    expectType<(typeof objectValueItems)[number], typeof value>(value);
    item.value.code;
    value.value.code;
    return value != null && item.value.code === value.value.code;
  }}
/>

<Select.Root
  multiple
  defaultValue={['javascript', 'typescript']}
  onValueChange={(value) => {
    value.pop();
  }}
/>

<Select.Root
  defaultValue="javascript"
  onValueChange={(value) => {
    // @ts-expect-error
    value.pop();
  }}
/>

<Select.Root
  multiple
  onValueChange={(value) => {
    value.pop();
  }}
/>

<!-- Dynamic boolean `multiple` -->
<Select.Root
  multiple={dynamicMultiple}
  onValueChange={(value) => {
    // @ts-expect-error
    value.pop();
  }}
/>

<Select.Root
  defaultValue="test"
  onValueChange={(value) => {
    // @ts-expect-error
    value.length;
  }}
/>

<Select.Root
  defaultValue={[{ id: 2, name: 'Bob' }]}
  itemToStringLabel={(item) => item.name}
  itemToStringValue={(item) => String(item.id)}
  isItemEqualToValue={(item, value) => item.id === value.id}
  defaultOpen
  multiple
/>

<!-- Should accept null value -->
<Select.Root items={objectItemsReadonly} value={null} />

<!-- App2: non-nullable state value -->
<Select.Root
  value={nonNullableStringValue}
  onValueChange={(newValue) => {
    // @ts-expect-error
    newValue.length;
    // @ts-expect-error - user is forced to type state with null even if they don't want to allow null
    setNonNullableStringValue(newValue);
  }}
/>

<!-- App3: nullable state value -->
<Select.Root
  value={nullableStringValue}
  onValueChange={(newValue) => {
    // @ts-expect-error
    newValue.length;
    setNullableStringValue(newValue);
  }}
/>

<!-- ReadonlyMultipleValues -->
<Select.Root multiple value={readonlyValue} onValueChange={setArrayValue} />
<Select.Root multiple defaultValue={readonlyValue} onValueChange={setArrayValue} />
<Select.Root
  multiple
  value={tupleValue}
  onValueChange={(newValue) => {
    expectType<('javascript' | 'typescript')[], typeof newValue>(newValue);
    newValue.pop();
  }}
/>
<Select.Root multiple defaultValue={tupleValue} onValueChange={setArrayValue} />

<!-- Filterable select & onItemHighlighted -->
<Select.FilterProvider
  bind:value={filterQuery}
  autoHighlight="always"
  onValueChange={(nextValue, details) => {
    expectType<string, typeof nextValue>(nextValue);
    expectType<SelectFilterProviderChangeEventDetails, typeof details>(details);
    expectType<boolean | undefined, typeof details.isItemPress>(details.isItemPress);
  }}
>
  <Select.Root
    items={objectItems}
    defaultValue="a"
    onItemHighlighted={(itemValue, details) => {
      expectType<string | undefined, typeof itemValue>(itemValue);
      expectType<SelectRootHighlightEventDetails, typeof details>(details);
      expectType<number, typeof details.index>(details.index);
    }}
  >
    <Select.Trigger />
    <Select.Portal>
      <Select.Positioner>
        <Select.Popup>
          <Select.Input
            class={(state) => {
              expectType<SelectInputState, typeof state>(state);
              return state.highlighted ? 'hi' : '';
            }}
          />
          <Select.Clear
            class={(state) => {
              expectType<SelectClearState, typeof state>(state);
              return state.disabled ? 'dis' : '';
            }}
          />
          <Select.Empty>No matches</Select.Empty>
          <Select.List>
            <Select.Item value="a">Apple</Select.Item>
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
</Select.FilterProvider>
