<script lang="ts">
  import { OTPField } from '../index.js';
  import { Field } from '../../field/index.js';

  let {
    defaultValue = '',
    onValueComplete,
  }: {
    defaultValue?: string;
    onValueComplete?: (value: string) => void;
  } = $props();
</script>

<Field.Root>
  <Field.Label>Verification code</Field.Label>
  <OTPField.Root length={4} {defaultValue} {onValueComplete} data-testid="otp-root">
    <OTPField.Input data-testid="slot-0" />
    <OTPField.Input data-testid="slot-1" aria-label="Second digit" />
    <OTPField.Input data-testid="slot-2" aria-label="Third digit" />
    <OTPField.Input data-testid="slot-3" aria-label="Fourth digit" />
  </OTPField.Root>
</Field.Root>
