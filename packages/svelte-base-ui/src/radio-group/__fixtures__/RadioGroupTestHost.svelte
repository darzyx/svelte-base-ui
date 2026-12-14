<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { RadioGroup } from '../index.js';
  import { Radio } from '../../radio/index.js';

  let {
    defaultValue = 'a',
    onValueChange,
    disabled = false,
    readOnly = false,
    required = false,
    disableB = false,
    direction = 'ltr',
    inForm = false,
  }: {
    defaultValue?: string;
    onValueChange?: (val: unknown, details: any) => void;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    disableB?: boolean;
    direction?: 'ltr' | 'rtl';
    inForm?: boolean;
  } = $props();
</script>

{#snippet group()}
  <DirectionProvider {direction}>
    <RadioGroup
      name="choice"
      {defaultValue}
      {disabled}
      {readOnly}
      {required}
      {onValueChange}
      data-testid="rg"
    >
      <Radio.Root value="a" data-testid="r-a">A</Radio.Root>
      <Radio.Root value="b" disabled={disableB} data-testid="r-b">B</Radio.Root>
      <Radio.Root value="c" data-testid="r-c">C</Radio.Root>
    </RadioGroup>
  </DirectionProvider>
{/snippet}

{#if inForm}
  <form data-testid="rg-form">
    {@render group()}
  </form>
{:else}
  {@render group()}
{/if}
