<script lang="ts">
  import { OTPField, type OTPFieldRootProps } from '../../index.js';
  import { Field } from '../../../field/index.js';
  import { Form } from '../../../form/index.js';
  import { Input } from '../../../input/index.js';
  import { Portal } from '../../../internals/portal/index.js';

  export type OTPRootScenario =
    | 'default'
    | 'three-slots'
    | 'grouped-layout'
    | 'stale-controlled-complete'
    | 'async-controlled-complete'
    | 'controlled-complete-to-complete'
    | 'field-label'
    | 'field-description'
    | 'field-onblur-validation'
    | 'root-aria-labelledby'
    | 'mask-slot-override'
    | 'stale-controlled-focus'
    | 'async-controlled-focus'
    | 'native-form'
    | 'native-form-autosubmit'
    | 'native-form-no-requestsubmit'
    | 'native-form-two-forms-unscoped'
    | 'native-form-portaled-inputs'
    | 'base-form-autosubmit'
    | 'base-form-invalid-autosubmit'
    | 'base-form-focus-first-invalid'
    | 'base-form-errors-lock'
    | 'external-form-autosubmit'
    | 'external-non-form-autosubmit'
    | 'external-clear-button'
    | 'external-clear-timeout'
    | 'trailing-slots'
    | 'focused-without-blur'
    | 'focused-slot-move-unmount'
    | 'focused-slot-unmount'
    | 'mismatch-5-inputs'
    | 'mismatch-1-input'
    | 'invalid-length';

  export interface OTPFieldRootUpstreamHostProps {
    scenario?: OTPRootScenario;
    length?: number;
    id?: string;
    name?: string;
    form?: string;
    value?: string | undefined;
    defaultValue?: string;
    validationType?: OTPFieldRootProps['validationType'];
    inputMode?: OTPFieldRootProps['inputMode'];
    autoComplete?: string;
    autoSubmit?: boolean;
    mask?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    ariaDescribedBy?: string;
    dataTestId?: string;
    normalizeValue?: (value: string) => string;
    onValueChange?: OTPFieldRootProps['onValueChange'];
    onValueComplete?: OTPFieldRootProps['onValueComplete'];
    onValueInvalid?: OTPFieldRootProps['onValueInvalid'];
    onSubmit?: (event: SubmitEvent) => void;
    onOtherSubmit?: (event: SubmitEvent) => void;
    validate?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
  }

  let {
    scenario = 'default',
    length = 6,
    id,
    name,
    form,
    value,
    defaultValue = '',
    validationType = 'numeric',
    inputMode,
    autoComplete = 'one-time-code',
    autoSubmit = false,
    mask = false,
    disabled = false,
    readOnly = false,
    required = false,
    firstMounted = true,
    firstDisabled = false,
    ariaDescribedBy,
    dataTestId,
    normalizeValue,
    onValueChange,
    onValueComplete,
    onValueInvalid,
    onSubmit,
    onOtherSubmit,
    validate,
  }: OTPFieldRootUpstreamHostProps = $props();

  let staleCompleteVal = $state('');
  let asyncCompleteVal = $state('');
  let completeToCompleteVal = $state('123456');
  let staleFocusVal = $state('');
  let asyncFocusVal = $state('');
  let externalClearVal = $state('111111');
  let externalTimeoutVal = $state('');
</script>

{#snippet slots(count: number)}
  {#each Array.from({ length: count }, (_, idx) => idx) as i (i)}
    <OTPField.Input />
  {/each}
{/snippet}

{#if scenario === 'default'}
  <OTPField.Root
    {length}
    {id}
    {name}
    {form}
    {value}
    {defaultValue}
    {validationType}
    {inputMode}
    {autoComplete}
    {autoSubmit}
    {mask}
    {disabled}
    {readOnly}
    {required}
    {normalizeValue}
    {onValueChange}
    {onValueComplete}
    {onValueInvalid}
    aria-describedby={ariaDescribedBy}
    data-testid={dataTestId}
  >
    {@render slots(length)}
  </OTPField.Root>
{:else if scenario === 'three-slots'}
  <OTPField.Root defaultValue="123" length={3}>
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
  </OTPField.Root>
{:else if scenario === 'grouped-layout'}
  <OTPField.Root defaultValue="123456" length={6}>
    <div data-testid="first-group">
      <OTPField.Input />
      <OTPField.Input />
      <OTPField.Input />
    </div>
    <OTPField.Separator>-</OTPField.Separator>
    <div data-testid="second-group">
      <OTPField.Input />
      <OTPField.Input />
      <OTPField.Input />
    </div>
  </OTPField.Root>
{:else if scenario === 'stale-controlled-complete'}
  <OTPField.Root
    length={6}
    bind:value={() => staleCompleteVal, () => {}}
    onValueChange={() => {}}
    {onValueComplete}
  >
    {@render slots(6)}
  </OTPField.Root>
  <button type="button" onclick={() => (staleCompleteVal = '654321')}>Apply value</button>
{:else if scenario === 'async-controlled-complete'}
  <OTPField.Root
    length={6}
    bind:value={() => asyncCompleteVal, () => {}}
    onValueChange={(nextValue) => {
      setTimeout(() => {
        asyncCompleteVal = nextValue;
      }, 10);
    }}
    {onValueComplete}
  >
    {@render slots(6)}
  </OTPField.Root>
{:else if scenario === 'controlled-complete-to-complete'}
  <OTPField.Root
    length={6}
    bind:value={() => completeToCompleteVal, () => {}}
    onValueChange={() => {}}
    {onValueComplete}
  >
    {@render slots(6)}
  </OTPField.Root>
  <button type="button" onclick={() => (completeToCompleteVal = '654321')}>Apply value</button>
{:else if scenario === 'field-label'}
  <Field.Root>
    <Field.Label>Verification code</Field.Label>
    <OTPField.Root length={6}>
      {@render slots(6)}
    </OTPField.Root>
  </Field.Root>
{:else if scenario === 'field-description'}
  <Field.Root>
    <p id="external-description">Use your backup phone.</p>
    <Field.Label data-testid="label">Verification code</Field.Label>
    <Field.Description id="説明">Enter the code.</Field.Description>
    <Field.Description id="expiry">It expires in five minutes.</Field.Description>
    {@const describedBy = '\t external-description\n説明  external-description '}
    <OTPField.Root length={6} aria-describedby={describedBy}>
      {@render slots(6)}
    </OTPField.Root>
  </Field.Root>
{:else if scenario === 'field-onblur-validation'}
  <Form>
    <Field.Root name="otp" validationMode="onBlur" {validate}>
      <OTPField.Root length={6} validationType="none">
        {@render slots(6)}
      </OTPField.Root>
    </Field.Root>
  </Form>
  <button type="button">Outside</button>
{:else if scenario === 'root-aria-labelledby'}
  <span id="label-id">Verification code</span>
  <OTPField.Root length={6} aria-labelledby="label-id">
    {@render slots(6)}
  </OTPField.Root>
{:else if scenario === 'mask-slot-override'}
  <OTPField.Root length={1} mask>
    <OTPField.Input type="tel" />
  </OTPField.Root>
{:else if scenario === 'stale-controlled-focus'}
  <OTPField.Root length={6} bind:value={() => staleFocusVal, () => {}} onValueChange={() => {}}>
    {@render slots(6)}
  </OTPField.Root>
  <button type="button" onclick={() => (staleFocusVal = '9')}>Apply value</button>
{:else if scenario === 'async-controlled-focus'}
  <OTPField.Root
    length={6}
    bind:value={() => asyncFocusVal, () => {}}
    onValueChange={(nextValue) => {
      setTimeout(() => {
        asyncFocusVal = nextValue;
      }, 10);
    }}
  >
    {@render slots(6)}
  </OTPField.Root>
{:else if scenario === 'native-form'}
  <form data-testid="form" onsubmit={onSubmit}>
    <OTPField.Root length={6} {defaultValue} {name} {required} {autoSubmit}>
      {@render slots(6)}
    </OTPField.Root>
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'native-form-autosubmit'}
  <form onsubmit={onSubmit}>
    <OTPField.Root length={6} {name} {required} {autoSubmit}>
      {@render slots(6)}
    </OTPField.Root>
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'native-form-no-requestsubmit'}
  <form aria-label="verification" onsubmit={onSubmit}>
    <OTPField.Root length={6} name="otp" autoSubmit {onValueComplete}>
      {@render slots(6)}
    </OTPField.Root>
  </form>
{:else if scenario === 'native-form-two-forms-unscoped'}
  <form onsubmit={onSubmit}>
    <OTPField.Root length={6} autoSubmit>
      {@render slots(6)}
    </OTPField.Root>
  </form>
  <form onsubmit={onOtherSubmit}>
    <Input aria-label="Unrelated input" />
  </form>
{:else if scenario === 'native-form-portaled-inputs'}
  <form onsubmit={onSubmit}>
    <OTPField.Root length={6} autoSubmit>
      <Portal>
        {@render slots(6)}
      </Portal>
    </OTPField.Root>
  </form>
{:else if scenario === 'external-clear-button'}
  <OTPField.Root length={6} bind:value={externalClearVal}>
    {@render slots(6)}
  </OTPField.Root>
  <button type="button" onclick={() => (externalClearVal = '')}>Clear</button>
{:else if scenario === 'external-clear-timeout'}
  <OTPField.Root
    length={6}
    bind:value={externalTimeoutVal}
    onValueComplete={() => {
      setTimeout(() => {
        externalTimeoutVal = '';
      }, 300);
    }}
  >
    {@render slots(6)}
  </OTPField.Root>
{:else if scenario === 'trailing-slots'}
  <OTPField.Root {length} {value} {onValueChange}>
    {#each Array.from({ length }, (_, idx) => 6 - length + idx) as key (key)}
      <OTPField.Input />
    {/each}
  </OTPField.Root>
{:else if scenario === 'base-form-autosubmit'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="otp">
      <OTPField.Root length={6} autoSubmit>
        {@render slots(6)}
      </OTPField.Root>
    </Field.Root>
  </Form>
{:else if scenario === 'base-form-invalid-autosubmit'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="otp" validate={() => 'Invalid OTP'}>
      <OTPField.Root length={6} autoSubmit>
        {@render slots(6)}
      </OTPField.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'base-form-focus-first-invalid'}
  <Form>
    <Field.Root name="email" validate={() => 'Required'}>
      <Field.Label>Email</Field.Label>
      <Field.Control />
      <Field.Error />
    </Field.Root>
    <Field.Root name="otp">
      <OTPField.Root length={6} autoSubmit>
        {@render slots(6)}
      </OTPField.Root>
    </Field.Root>
  </Form>
{:else if scenario === 'base-form-errors-lock'}
  <Form errors={{ otp: 'test' }}>
    <Field.Root name="otp">
      <OTPField.Root
        length={6}
        {readOnly}
        {disabled}
        {onValueChange}
        {onValueInvalid}
        {onValueComplete}
      >
        {@render slots(6)}
      </OTPField.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'external-form-autosubmit'}
  <form id="verification-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <OTPField.Root length={6} form="verification-form" name="otp" autoSubmit>
    {@render slots(6)}
  </OTPField.Root>
{:else if scenario === 'external-non-form-autosubmit'}
  <div id="verification-form"></div>
  <form onsubmit={onSubmit}>
    <OTPField.Root length={6} form="verification-form" name="otp" autoSubmit>
      {@render slots(6)}
    </OTPField.Root>
  </form>
{:else if scenario === 'focused-without-blur'}
  <Field.Root data-testid="field">
    {#if firstMounted}
      <OTPField.Root length={6} data-testid="first" disabled={firstDisabled}>
        {@render slots(6)}
      </OTPField.Root>
    {/if}
  </Field.Root>
{:else if scenario === 'focused-slot-move-unmount'}
  <Field.Root data-testid="field">
    <OTPField.Root length={firstMounted ? 3 : 2} defaultValue="1" data-testid="otp">
      {#if firstMounted}
        <OTPField.Input />
      {/if}
      <OTPField.Input />
      <OTPField.Input />
    </OTPField.Root>
  </Field.Root>
{:else if scenario === 'focused-slot-unmount'}
  <Field.Root data-testid="field">
    <OTPField.Root length={3} data-testid="otp">
      {#if firstMounted}
        <OTPField.Input />
      {/if}
      <OTPField.Input />
      <OTPField.Input />
    </OTPField.Root>
  </Field.Root>
{:else if scenario === 'mismatch-5-inputs'}
  <OTPField.Root length={6}>
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
    <OTPField.Input />
  </OTPField.Root>
{:else if scenario === 'mismatch-1-input'}
  <OTPField.Root length={2}>
    <OTPField.Input />
  </OTPField.Root>
{:else if scenario === 'invalid-length'}
  <OTPField.Root {length} />
{/if}
