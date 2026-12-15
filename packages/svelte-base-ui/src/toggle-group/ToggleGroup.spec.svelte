<script lang="ts">
  import { expectType } from '../test/expectType.js';
  import { ToggleGroup, type ToggleGroupProps } from './index.js';

  const toggleDefaultValueReadonly = (value: NonNullable<ToggleGroupProps['defaultValue']>) =>
    expectType<readonly string[], typeof value>(value);
  void toggleDefaultValueReadonly;

  const toggleValueReadonly = (value: NonNullable<ToggleGroupProps['value']>) =>
    expectType<readonly string[], typeof value>(value);
  void toggleValueReadonly;

  const values = ['a', 'b', 'c'];

  const narrowedValues = ['a', 'b', 'c'] as const;
  type ReadonlyValue = (typeof narrowedValues)[number];
</script>

<ToggleGroup
  value={values}
  onValueChange={(value) => {
    expectType<string[], typeof value>(value);
  }}
/>

<ToggleGroup
  value={narrowedValues}
  onValueChange={(value) => {
    expectType<ReadonlyValue[], typeof value>(value);
  }}
/>
