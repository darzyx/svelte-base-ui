<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { OTPField } from '../index.js';

  let {
    length = 4,
    defaultValue = '',
    validationType = 'numeric',
    mask = false,
    disabled = false,
    readOnly = false,
    name = 'otp',
    direction = 'ltr',
    inForm = false,
    onValueChange,
    onValueComplete,
    onValueInvalid,
  }: {
    length?: number;
    defaultValue?: string;
    validationType?: 'numeric' | 'alpha' | 'alphanumeric' | 'none';
    mask?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    name?: string;
    direction?: 'ltr' | 'rtl';
    inForm?: boolean;
    onValueChange?: (val: string, details: any) => void;
    onValueComplete?: (val: string, details: any) => void;
    onValueInvalid?: (invalid: string, details: any) => void;
  } = $props();
</script>

{#snippet otpWidget()}
  <DirectionProvider {direction}>
    <OTPField.Root
      {length}
      {defaultValue}
      {validationType}
      {mask}
      {disabled}
      {readOnly}
      {name}
      {onValueChange}
      {onValueComplete}
      {onValueInvalid}
      data-testid="otp-root"
    >
      {#each Array.from({ length }, (_, idx) => idx) as i (i)}
        <OTPField.Input data-testid={`slot-${i}`} />
      {/each}
    </OTPField.Root>
  </DirectionProvider>
{/snippet}

{#if inForm}
  <form data-testid="otp-form">
    {@render otpWidget()}
    <button type="reset" data-testid="otp-reset">Reset</button>
  </form>
{:else}
  {@render otpWidget()}
{/if}
