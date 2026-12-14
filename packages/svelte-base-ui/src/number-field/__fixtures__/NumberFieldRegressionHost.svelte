<script lang="ts">
  import { NumberField } from '../index.js';

  let {
    defaultValue = null,
    min,
    max,
    step = 1,
    allowOutOfRange = false,
    allowWheelScrub = false,
    readOnly = false,
    onValueChange,
    onValueCommitted,
  }: {
    defaultValue?: number | null;
    min?: number;
    max?: number;
    step?: number;
    allowOutOfRange?: boolean;
    allowWheelScrub?: boolean;
    readOnly?: boolean;
    onValueChange?: (val: number | null, details: any) => void;
    onValueCommitted?: (val: number | null, details: any) => void;
  } = $props();
</script>

<NumberField.Root
  {defaultValue}
  {min}
  {max}
  {step}
  {allowOutOfRange}
  {allowWheelScrub}
  {readOnly}
  {onValueChange}
  {onValueCommitted}
  name="qty"
  data-testid="nf-root"
>
  <NumberField.Group data-testid="nf-group">
    <NumberField.Decrement data-testid="nf-dec">-</NumberField.Decrement>
    <NumberField.Input data-testid="nf-input" />
    <NumberField.Increment data-testid="nf-inc">+</NumberField.Increment>
  </NumberField.Group>
</NumberField.Root>
