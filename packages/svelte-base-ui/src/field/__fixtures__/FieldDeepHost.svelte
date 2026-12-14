<script lang="ts">
  import { Form } from '../../form/index.js';
  import { Field } from '../index.js';
  import { Input } from '../../input/index.js';
  import { Checkbox } from '../../checkbox/index.js';

  let {
    validationMode = 'onBlur',
    validationDebounceTime = 0,
    nativeLabel = true,
    userDescribedBy,
    validatePassword,
    validateConfirm,
    itemDisabled = false,
    forceError = false,
    onFormSubmit,
  }: {
    validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    validationDebounceTime?: number;
    nativeLabel?: boolean;
    userDescribedBy?: string;
    validatePassword?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
    validateConfirm?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
    itemDisabled?: boolean;
    forceError?: boolean;
    onFormSubmit?: (values: Record<string, any>) => void;
  } = $props();
</script>

<Form {validationMode} {onFormSubmit} data-testid="deep-form">
  <Field.Root
    name="password"
    validate={validatePassword}
    {validationMode}
    {validationDebounceTime}
    data-testid="pw-field"
  >
    {#if nativeLabel}
      <Field.Label {nativeLabel} data-testid="pw-label">Password</Field.Label>
    {:else}
      <Field.Label {nativeLabel} data-testid="pw-label">
        {#snippet render(props)}
          <div {...props}>Password</div>
        {/snippet}
      </Field.Label>
    {/if}
    <Input
      required
      pattern={'.{4,}'}
      aria-describedby={userDescribedBy}
      data-testid="pw-input"
    />
    <Field.Description data-testid="pw-desc">At least 4 chars</Field.Description>
    <Field.Error match={forceError ? true : undefined} data-testid="pw-err" />
    <Field.Validity>
      {#snippet children(validity)}
        <span data-testid="pw-validity">
          {String(validity.validity.valid)}|{validity.error}
        </span>
      {/snippet}
    </Field.Validity>
  </Field.Root>

  <Field.Root name="confirm" validate={validateConfirm} {validationMode} data-testid="confirm-field">
    <Field.Label data-testid="confirm-label">Confirm</Field.Label>
    <Input required data-testid="confirm-input" />
    <Field.Error data-testid="confirm-err" />
  </Field.Root>

  <Field.Root name="terms" data-testid="terms-field">
    <Field.Item disabled={itemDisabled} data-testid="confirm-item">
      <Checkbox.Root data-testid="item-cb" />
    </Field.Item>
  </Field.Root>

  <button type="submit" data-testid="deep-submit">Go</button>
</Form>
