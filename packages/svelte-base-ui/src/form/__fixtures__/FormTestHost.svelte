<script lang="ts">
  import { Form } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Fieldset } from '../../fieldset/index.js';

  let {
    onFormSubmit,
    errors,
  }: {
    onFormSubmit?: (values: Record<string, any>) => void;
    errors?: Record<string, string | string[]>;
  } = $props();
</script>

<Form {onFormSubmit} {errors} data-testid="form">
  <Fieldset.Root data-testid="fieldset">
    <Fieldset.Legend data-testid="legend">Account</Fieldset.Legend>
    <Field.Root name="email">
      <Field.Label>Email</Field.Label>
      <Field.Control required type="email" data-testid="email-input" />
      <Field.Error data-testid="email-error" />
    </Field.Root>
  </Fieldset.Root>
  <button type="submit" data-testid="submit-btn">Submit</button>
</Form>
