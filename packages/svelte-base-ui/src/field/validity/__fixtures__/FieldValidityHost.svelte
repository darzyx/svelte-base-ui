<script lang="ts">
  import { Field, type FieldValidityState } from '../../index.js';
  import { Form } from '../../../form/index.js';

  let {
    scenario,
    validationMode = 'onBlur',
    validate,
    onValidity,
  }: {
    scenario:
      | 'stale-custom-value-missing'
      | 'bad-input-defer'
      | 'on-submit'
      | 'on-blur'
      | 'on-blur-string-error'
      | 'on-blur-array-error';
    validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    validate?: (value: unknown) => string | string[] | null | void;
    onValidity?: (state: FieldValidityState) => void;
  } = $props();

  function capture(state: FieldValidityState): string {
    onValidity?.(state);
    return '';
  }
</script>

{#if scenario === 'stale-custom-value-missing'}
  <Form>
    <Field.Root {validationMode} {validate}>
      <Field.Control required />
      <Field.Error match="valueMissing">Required</Field.Error>
      <Field.Validity>
        {#snippet children(validity)}
          {capture(validity)}
        {/snippet}
      </Field.Validity>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'bad-input-defer'}
  <Field.Root validationMode="onBlur" validate={() => 'custom error'}>
    <Field.Control type="number" required />
    <Field.Error match="valueMissing">Required</Field.Error>
    <Field.Error match="badInput">Invalid number</Field.Error>
    <Field.Validity>
      {#snippet children(validity)}
        {capture(validity)}
      {/snippet}
    </Field.Validity>
  </Field.Root>
{:else if scenario === 'on-submit'}
  <Form>
    <Field.Root>
      <Field.Control required />
      <Field.Validity>
        {#snippet children(validity)}
          {capture(validity)}
        {/snippet}
      </Field.Validity>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'on-blur'}
  <Field.Root validationMode="onBlur">
    <Field.Control required />
    <Field.Validity>
      {#snippet children(validity)}
        {capture(validity)}
      {/snippet}
    </Field.Validity>
  </Field.Root>
{:else if scenario === 'on-blur-string-error'}
  <Field.Root validationMode="onBlur" validate={() => 'error'}>
    <Field.Control />
    <Field.Validity>
      {#snippet children(validity)}
        {capture(validity)}
      {/snippet}
    </Field.Validity>
  </Field.Root>
{:else if scenario === 'on-blur-array-error'}
  <Field.Root validationMode="onBlur" validate={() => ['1', '2']}>
    <Field.Control />
    <Field.Validity>
      {#snippet children(validity)}
        {capture(validity)}
      {/snippet}
    </Field.Validity>
  </Field.Root>
{/if}
