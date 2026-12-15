<script lang="ts">
  import { Autocomplete } from '../index.js';
  import { Combobox } from '../../combobox/index.js';
  import { expectType } from '../../test/expectType.js';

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

  const groupItemsReadonly = [
    {
      value: 'fruits',
      items: [
        { value: 'a', label: 'apple' },
        { value: 'b', label: 'banana' },
        { value: 'c', label: 'cherry' },
      ],
    },
    {
      value: 'vegetables',
      items: [
        { value: 'd', label: 'daikon' },
        { value: 'e', label: 'endive' },
        { value: 'f', label: 'fennel' },
      ],
    },
  ] as const;

  function checkInvalidValueProp() {
    Autocomplete.Root(null as any, {
      items: objectItems,
      // @ts-expect-error value refers to the input value, not the item object
      value: objectItems[0],
    });
  }
  void checkInvalidValueProp;

  function CollectionApp() {
    const collection = Combobox.createItems(objectItems, {
      getValue: (item) => item.value,
      getLabel: (item) => item.label,
    });

    Autocomplete.Root(null as any, {
      // @ts-expect-error Autocomplete has no item type parameter, so collections are not accepted.
      items: collection,
    });
  }
  void CollectionApp;

  let controlledValue = $state('a');
</script>

<Autocomplete.Root
  items={objectItems}
  itemToStringValue={(item) => {
    return item.value;
  }}
/>

<Autocomplete.Root
  items={groupItemsReadonly}
  itemToStringValue={(item) => {
    return item.label;
  }}
/>

<Autocomplete.Root
  items={groupItemsReadonly}
  itemToStringValue={(item) => {
    // @ts-expect-error - item is the nested item from groups, not the group itself
    return item.items;
  }}
/>

<Autocomplete.Root
  items={objectItems}
  defaultValue="a"
  onValueChange={(value) => {
    value.startsWith('a');
  }}
/>

<Autocomplete.Root
  items={objectItemsReadonly}
  defaultValue="a"
  onValueChange={(value) => {
    value.startsWith('a');
  }}
/>

<Autocomplete.Root
  items={objectItems}
  value="a"
  onValueChange={(value) => {
    value.startsWith('a');
  }}
/>

<Autocomplete.Root
  items={objectItems}
  defaultValue="a"
  itemToStringValue={(item) => {
    return item.value;
  }}
/>

<Autocomplete.Root
  defaultValue="javascript"
  onValueChange={(value) => {
    // @ts-expect-error
    value.pop();
  }}
/>

<Autocomplete.Root
  defaultValue="test"
  onValueChange={(value, eventDetails) => {
    value.length;
    // @ts-expect-error isItemPress is only emitted by multiple-selection Combobox
    eventDetails.isItemPress;
  }}
/>

<Autocomplete.Root
  bind:value={controlledValue}
  onValueChange={(newValue) => {
    newValue.length;
  }}
/>

<Autocomplete.Root
  onItemHighlighted={(_item, details) => {
    if (details.reason === 'pointer') {
      expectType<MouseEvent | PointerEvent, typeof details.event>(details.event);
      // @ts-expect-error Hover can report a MouseEvent without pointer-specific methods.
      details.event.getCoalescedEvents();
      if (details.event instanceof PointerEvent) {
        expectType<PointerEvent, typeof details.event>(details.event);
        details.event.getCoalescedEvents();
      }
    } else if (details.reason === 'keyboard') {
      expectType<KeyboardEvent, typeof details.event>(details.event);
    } else {
      expectType<Event, typeof details.event>(details.event);
    }
  }}
/>
