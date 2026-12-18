<script lang="ts">
  import type { Component } from 'svelte';
  import { expectType } from '../../test/expectType.js';
  import {
    ListboxPreview as Listbox,
    type ListboxPreviewItemProps as ListboxItemProps,
    type ListboxPreviewRootProps as ListboxRootProps,
  } from '../index.js';

  let singleValue = $state<string | null>('a');
  const setSingleValue = (next: string | null) => {
    singleValue = next;
  };

  let multipleValue = $state<string[]>([]);
  const setMultipleValue = (next: string[]) => {
    multipleValue = next;
  };

  const StringListboxRoot: Component<ListboxRootProps<string>> = Listbox.Root;

  // Prop-level @ts-expect-error checks matching upstream ListboxRoot.spec.tsx
  const _invalidSingleArrayDefault: ListboxRootProps<string, false> = {
    // @ts-expect-error -- single selection doesn't accept an array
    defaultValue: ['a'],
  };
  void _invalidSingleArrayDefault;

  const _invalidMultipleSingleDefault: ListboxRootProps<string, true> = {
    multiple: true,
    // @ts-expect-error -- multiple selection doesn't accept a single value
    defaultValue: 'a',
  };
  void _invalidMultipleSingleDefault;

  const _invalidOptInSingleDefault: ListboxRootProps<string, 'opt-in'> = {
    multiple: 'opt-in',
    // @ts-expect-error -- `multiple="opt-in"` doesn't accept a single value
    defaultValue: 'a',
  };
  void _invalidOptInSingleDefault;

  const _invalidRootName: ListboxRootProps<string> = {
    // @ts-expect-error -- Listbox doesn't take part in form submission
    name: 'fruit',
  };
  void _invalidRootName;

  const _invalidRootLoopFocus: ListboxRootProps<string> = {
    // @ts-expect-error -- focus doesn't wrap, following the APG listbox pattern
    loopFocus: true,
  };
  void _invalidRootLoopFocus;

  // @ts-expect-error -- use the Item's `label` prop to override the typeahead text
  const _invalidItemText = Listbox.ItemText;
  void _invalidItemText;

  const _invalidRootId: ListboxRootProps<string> = {
    // @ts-expect-error -- set the id on `Listbox.List`, which renders the listbox element
    id: 'artists',
  };
  void _invalidRootId;

  const _invalidRootItems: ListboxRootProps<string> = {
    // @ts-expect-error -- every item is rendered as a `Listbox.Item`
    items: ['a', 'b'],
  };
  void _invalidRootItems;

  // @ts-expect-error -- `value` is required
  const _invalidItemMissingValue: ListboxItemProps = {};
  void _invalidItemMissingValue;
</script>

<!-- Single selection takes and emits a single value. -->
<Listbox.Root
  defaultValue="a"
  onValueChange={(value) => {
    expectType<string | null, typeof value>(value);
  }}
/>

<!-- Multiple selection takes and emits an array. -->
<Listbox.Root
  multiple
  defaultValue={['a']}
  onValueChange={(value) => {
    expectType<string[], typeof value>(value);
  }}
/>

<!-- Controlled single and multiple with bind:value and onValueChange -->
<Listbox.Root bind:value={singleValue} onValueChange={setSingleValue} />
<Listbox.Root multiple bind:value={multipleValue} onValueChange={setMultipleValue} />

<!-- `multiple="opt-in"` also takes and emits an array. -->
<Listbox.Root
  multiple="opt-in"
  defaultValue={['a']}
  onValueChange={(value) => {
    expectType<string[], typeof value>(value);
  }}
/>

<StringListboxRoot
  onItemHighlighted={(itemValue, eventDetails) => {
    expectType<string | null | undefined, typeof itemValue>(itemValue);
    expectType<number, typeof eventDetails.index>(eventDetails.index);
    if (eventDetails.reason === 'keyboard') {
      expectType<KeyboardEvent, typeof eventDetails.event>(eventDetails.event);
    }
  }}
/>

<Listbox.Item value={null} />
