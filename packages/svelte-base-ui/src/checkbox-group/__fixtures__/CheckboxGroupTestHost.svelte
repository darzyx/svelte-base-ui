<script lang="ts">
  import { CheckboxGroup } from '../index.js';
  import { Checkbox } from '../../checkbox/index.js';

  let {
    defaultValue = ['apple'],
    allValues = ['apple', 'banana', 'cherry'],
    onValueChange,
    disabled = false,
    inForm = false,
  }: {
    defaultValue?: string[];
    allValues?: string[];
    onValueChange?: (val: string[], details: any) => void;
    disabled?: boolean;
    inForm?: boolean;
  } = $props();

  let value = $state<string[] | undefined>(undefined);
</script>

{#snippet group()}
  <CheckboxGroup
    {allValues}
    {defaultValue}
    bind:value
    {disabled}
    {onValueChange}
    data-testid="cb-group"
  >
    <Checkbox.Root parent data-testid="cb-parent">All</Checkbox.Root>
    <Checkbox.Root name="fruits" value="apple" data-testid="cb-apple">Apple</Checkbox.Root>
    <Checkbox.Root name="fruits" value="banana" data-testid="cb-banana">Banana</Checkbox.Root>
    <Checkbox.Root name="fruits" value="cherry" data-testid="cb-cherry">Cherry</Checkbox.Root>
  </CheckboxGroup>
{/snippet}

{#if inForm}
  <form data-testid="cb-form">
    {@render group()}
  </form>
{:else}
  {@render group()}
{/if}
