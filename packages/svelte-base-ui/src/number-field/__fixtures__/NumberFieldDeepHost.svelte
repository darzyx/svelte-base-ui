<script lang="ts">
  import { NumberField } from '../index.js';

  let {
    defaultValue = null,
    min,
    max,
    step = 1,
    smallStep = 0.1,
    largeStep = 10,
    snapOnStep = false,
    allowOutOfRange = false,
    allowWheelScrub = false,
    locale,
    format,
    disabled = false,
    readOnly = false,
    name = 'qty',
    inForm = false,
    onValueChange,
    onValueCommitted,
  }: {
    defaultValue?: number | null;
    min?: number;
    max?: number;
    step?: number | 'any';
    smallStep?: number;
    largeStep?: number;
    snapOnStep?: boolean;
    allowOutOfRange?: boolean;
    allowWheelScrub?: boolean;
    locale?: Intl.LocalesArgument;
    format?: Intl.NumberFormatOptions;
    disabled?: boolean;
    readOnly?: boolean;
    name?: string;
    inForm?: boolean;
    onValueChange?: (val: number | null, details: any) => void;
    onValueCommitted?: (val: number | null, details: any) => void;
  } = $props();
</script>

{#snippet nf()}
  <NumberField.Root
    {defaultValue}
    {min}
    {max}
    {step}
    {smallStep}
    {largeStep}
    {snapOnStep}
    {allowOutOfRange}
    {allowWheelScrub}
    {locale}
    {format}
    {disabled}
    {readOnly}
    {name}
    {onValueChange}
    {onValueCommitted}
    data-testid="nf-root"
  >
    <NumberField.ScrubArea data-testid="nf-scrub">
      <span>Quantity</span>
      <NumberField.ScrubAreaCursor data-testid="nf-cursor" />
    </NumberField.ScrubArea>
    <NumberField.Group data-testid="nf-group">
      <NumberField.Decrement data-testid="nf-dec">-</NumberField.Decrement>
      <NumberField.Input data-testid="nf-input" />
      <NumberField.Increment data-testid="nf-inc">+</NumberField.Increment>
    </NumberField.Group>
  </NumberField.Root>
{/snippet}

{#if inForm}
  <form data-testid="nf-form">
    {@render nf()}
    <button type="reset" data-testid="nf-reset">Reset</button>
  </form>
{:else}
  {@render nf()}
{/if}
