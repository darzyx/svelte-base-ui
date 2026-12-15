<script lang="ts">
  import { Form } from '../../form/index.js';
  import { Fieldset } from '../../fieldset/index.js';
  import { Field } from '../index.js';
  import { Input } from '../../input/index.js';
  import { Switch } from '../../switch/index.js';

  let {
    errors,
    validationMode = 'onSubmit',
    fieldsetDisabled = false,
    onFormSubmit,
    validateEmail,
    onFormInstance,
  }: {
    errors?: Record<string, string | string[]>;
    validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    fieldsetDisabled?: boolean;
    onFormSubmit?: (values: Record<string, any>) => void;
    validateEmail?: (value: unknown) => string | null;
    onFormInstance?: (inst: { validate: (name?: string) => void } | null) => void;
  } = $props();

  let formInstance = $state<any>(null);
  let emailValue = $state<string | undefined>('');

  $effect(() => {
    onFormInstance?.(formInstance);
  });
</script>

<Form bind:this={formInstance} {errors} {validationMode} {onFormSubmit} data-testid="form">
  <Fieldset.Root disabled={fieldsetDisabled} data-testid="fieldset">
    <Fieldset.Legend data-testid="legend">Profile</Fieldset.Legend>

    <Field.Root name="email" validate={validateEmail} data-testid="email-field">
      <Field.Label data-testid="email-label">Email</Field.Label>
      <Input bind:value={emailValue} required data-testid="email-input" />
      <Field.Description data-testid="email-desc">Enter your work email</Field.Description>
      <Field.Error match="valueMissing" data-testid="email-missing-err">
        Email is required
      </Field.Error>
      <Field.Error data-testid="email-err" />
    </Field.Root>

    <Field.Root name="subscribe" data-testid="switch-field">
      <Field.Label data-testid="switch-label">Subscribe</Field.Label>
      <Switch.Root required data-testid="switch-input" />
      <Field.Error match="valueMissing" data-testid="switch-err">Must subscribe</Field.Error>
    </Field.Root>
  </Fieldset.Root>

  <button type="submit" data-testid="submit">Submit</button>
</Form>
