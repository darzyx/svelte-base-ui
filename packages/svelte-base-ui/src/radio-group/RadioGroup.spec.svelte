<script lang="ts">
  import type { Component } from 'svelte';
  import { expectType } from '../test/expectType.js';
  import { RadioGroup, type RadioGroupProps } from './index.js';

  const values = ['a', 'b', 'c'];

  const narrowedValues = ['a', 'b', 'c'] as const;
  type NarrowedValue = (typeof narrowedValues)[number];
  const narrowedIndex: number = 0;
  const narrowedValue = narrowedValues[narrowedIndex];

  const NarrowedRadioGroup: Component<RadioGroupProps<NarrowedValue>> = RadioGroup;
  const NullableStringRadioGroup: Component<RadioGroupProps<string | null>> = RadioGroup;
</script>

<RadioGroup
  value={values[0]}
  onValueChange={(value) => {
    expectType<string, typeof value>(value);
  }}
/>

<RadioGroup
  value={narrowedValue}
  onValueChange={(value) => {
    expectType<NarrowedValue, typeof value>(value);
  }}
/>

<RadioGroup
  defaultValue={narrowedValue}
  onValueChange={(value) => {
    expectType<NarrowedValue, typeof value>(value);
  }}
/>

<NarrowedRadioGroup
  value={narrowedValue}
  onValueChange={(value) => {
    expectType<NarrowedValue, typeof value>(value);
  }}
/>

<NullableStringRadioGroup
  onValueChange={(value) => {
    expectType<string | null, typeof value>(value);
  }}
/>

<RadioGroup
  value={null}
  onValueChange={(value) => {
    expectType<null, typeof value>(value);
  }}
/>

<RadioGroup
  defaultValue={null}
  onValueChange={(value) => {
    expectType<null, typeof value>(value);
  }}
/>
