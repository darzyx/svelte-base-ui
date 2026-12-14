<script lang="ts">
  import { CheckboxGroup } from '../index.js';
  import { Checkbox } from '../../checkbox/index.js';

  let {
    defaultValue = ['apple'],
    allValues = ['apple', 'banana', 'cherry'],
    onValueChange,
    disabled = false,
  }: {
    defaultValue?: string[];
    allValues?: string[];
    onValueChange?: (val: string[], details: any) => void;
    disabled?: boolean;
  } = $props();

  let value = $state<string[] | undefined>(undefined);
</script>

<CheckboxGroup
  {allValues}
  {defaultValue}
  bind:value
  {disabled}
  {onValueChange}
  data-testid="cb-group"
>
  <Checkbox.Root parent data-testid="cb-parent">All</Checkbox.Root>
  <Checkbox.Root value="apple" data-testid="cb-apple">Apple</Checkbox.Root>
  <Checkbox.Root value="banana" data-testid="cb-banana">Banana</Checkbox.Root>
  <Checkbox.Root value="cherry" data-testid="cb-cherry">Cherry</Checkbox.Root>
</CheckboxGroup>
