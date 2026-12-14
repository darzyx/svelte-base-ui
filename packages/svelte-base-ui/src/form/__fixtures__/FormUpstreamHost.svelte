<script lang="ts">
  import { Form, type FormProps } from '../index.js';
  import { Checkbox } from '../../checkbox/index.js';
  import { Field } from '../../field/index.js';
  import { Fieldset } from '../../fieldset/index.js';
  import { NumberField } from '../../number-field/index.js';
  import { Switch } from '../../switch/index.js';
  import type { BaseUIEvent } from '../../types/index.js';

  let {
    scenario,
    onSubmit,
    onFormSubmit,
    validate,
    validationMode = 'onBlur',
    firstContainer,
    secondContainer,
    initialValidate,
    renamedValidate,
    replacementValidate,
  }: {
    scenario:
      | 'no-submit-errors'
      | 'focus-first-invalid-custom-native'
      | 'keep-focus-after-change'
      | 'disconnected-trees'
      | 'reordered-keyed-fields'
      | 'pending-async-submit'
      | 'onblur-cross-field-submit'
      | 'retire-stale-async-submit'
      | 'block-resolved-async'
      | 'unnamed-invalid'
      | 'same-name-scoped'
      | 'control-takeover'
      | 'unmounted-field'
      | 'disabled-fieldset'
      | 'fieldset-becomes-disabled'
      | 'control-becomes-disabled'
      | 'control-reenabled'
      | 'errors-invalid'
      | 'errors-none'
      | 'errors-async-replace'
      | 'errors-app'
      | 'errors-first-change-validate'
      | 'errors-invalid-prop-onchange'
      | 'errors-invalid-prop-onblur'
      | 'errors-multi-commit'
      | 'onformsubmit-valid'
      | 'onformsubmit-invalid'
      | 'invalid-prop-blocks-submit'
      | 'novalidate-default'
      | 'novalidate-false'
      | 'actions-validate-all'
      | 'actions-validate-one'
      | 'actions-replace-registration';
    onSubmit?: (event: BaseUIEvent<SubmitEvent>) => void;
    onFormSubmit?: (values: Record<string, any>, details: any) => void;
    validate?: (value: unknown, formValues?: Record<string, any>) => any;
    validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    firstContainer?: HTMLElement;
    secondContainer?: HTMLElement;
    initialValidate?: () => null;
    renamedValidate?: () => null;
    replacementValidate?: () => null;
  } = $props();

  let names = $state(['a', 'b']);
  let showEmail = $state(true);
  let disabled = $state(false);
  let asyncErrors = $state<FormProps['errors']>(undefined);
  let appErrors = $state<FormProps['errors']>({});
  let firstChangeErrors = $state<FormProps['errors']>({});
  let multiA = $state(false);
  let multiB = $state(false);
  let multiC = $state(false);
  const multiErrors = { a: 'A error', b: 'B error', c: 'C error' };

  let formInstance = $state<{ validate: (fieldName?: string) => void } | null>(null);
  let replaceStep = $state(0);
  const replaceVisible = $derived(replaceStep !== 2);
  const replaceName = $derived(replaceStep === 0 ? 'initial' : 'current');
  const replaceValidate = $derived(
    replaceStep === 0 ? initialValidate : replaceStep === 1 ? renamedValidate : replacementValidate,
  );

  function portalTo(target: HTMLElement | undefined) {
    return (node: HTMLElement) => {
      if (target) {
        target.appendChild(node);
      }
      return () => {
        node.remove();
      };
    };
  }
</script>

{#if scenario === 'no-submit-errors'}
  <Form onsubmit={onSubmit}>
    <Field.Root>
      <Field.Control required />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'focus-first-invalid-custom-native'}
  <Form {onFormSubmit}>
    <Field.Root name="custom" validate={() => 'custom error'}>
      <Field.Control data-testid="custom" />
    </Field.Root>
    <Field.Root name="native">
      <Field.Control data-testid="native" required />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'keep-focus-after-change'}
  <Form>
    <Field.Root name="a">
      <Checkbox.Root required data-testid="a" />
    </Field.Root>
    <Field.Root name="b">
      <Checkbox.Root required data-testid="b" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'disconnected-trees'}
  <Form>
    <div {@attach portalTo(firstContainer)}>
      <Field.Root name="a">
        <Checkbox.Root required data-testid="a" />
      </Field.Root>
    </div>
    <div {@attach portalTo(secondContainer)}>
      <Field.Root name="b">
        <Checkbox.Root required data-testid="b" />
      </Field.Root>
    </div>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'reordered-keyed-fields'}
  <button type="button" onclick={() => (names = ['b', 'a'])}>Reorder</button>
  <Form>
    {#each names as name (name)}
      <Field.Root {name}>
        <Checkbox.Root required data-testid={name} />
      </Field.Root>
    {/each}
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'pending-async-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root {validate}>
      <Field.Control />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'onblur-cross-field-submit'}
  <Form {onFormSubmit}>
    <Field.Root name="password" validationMode="onBlur">
      <Field.Control data-testid="password" />
    </Field.Root>
    <Field.Root name="confirmPassword" validationMode="onBlur" {validate}>
      <Field.Control data-testid="confirm" />
      <Field.Error data-testid="confirm-error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'retire-stale-async-submit'}
  <Form {onFormSubmit}>
    <Field.Root name="field" validationMode="onSubmit" {validate}>
      <Field.Control data-testid="control" defaultValue="bad" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'block-resolved-async'}
  <Form {onFormSubmit}>
    <Field.Root name="username" {validationMode} {validate}>
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'unnamed-invalid'}
  <Form onsubmit={onSubmit}>
    <Field.Root>
      <Switch.Root required />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'same-name-scoped'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="shared">
      <Switch.Root required data-testid="first" />
      <Field.Error data-testid="first-error" />
    </Field.Root>
    <Field.Root name="shared">
      <Switch.Root required defaultChecked data-testid="second" />
      <Field.Error data-testid="second-error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'control-takeover'}
  <Form onsubmit={onSubmit}>
    <Field.Root>
      <Switch.Root required data-testid="first" />
      <Switch.Root required defaultChecked data-testid="second" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'unmounted-field'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="name">
      <Field.Control defaultValue="Alice" />
    </Field.Root>

    <input type="checkbox" checked={showEmail} onchange={() => (showEmail = !showEmail)} />

    {#if showEmail}
      <Field.Root name="email">
        <Field.Control defaultValue="" required data-testid="email" />
      </Field.Root>
    {/if}

    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'disabled-fieldset'}
  <Form {onFormSubmit}>
    <Fieldset.Root disabled>
      <Field.Root name="disabled">
        <Field.Control required data-testid="disabled" />
      </Field.Root>
    </Fieldset.Root>
    <Field.Root name="enabled">
      <Field.Control defaultValue="sent" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'fieldset-becomes-disabled'}
  <Form {onFormSubmit}>
    <Fieldset.Root {disabled}>
      <Field.Root name="disabled">
        <Field.Control required data-testid="control" />
        <Field.Error data-testid="error" />
      </Field.Root>
    </Fieldset.Root>
    <button type="button" onclick={() => (disabled = true)}>Disable</button>
    <button type="button" onclick={() => (disabled = false)}>Enable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'control-becomes-disabled'}
  <Form {onFormSubmit}>
    <Field.Root name="disabled">
      <Field.Control {disabled} required data-testid="control" />
    </Field.Root>
    <button type="button" onclick={() => (disabled = true)}>Disable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'control-reenabled'}
  <Form {onFormSubmit}>
    <Field.Root name="control">
      <Field.Control {disabled} required data-testid="control" />
    </Field.Root>
    <button type="button" onclick={() => (disabled = true)}>Disable</button>
    <button type="button" onclick={() => (disabled = false)}>Enable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'errors-invalid'}
  <Form errors={{ foo: 'bar' }}>
    <Field.Root name="foo">
      <Field.Control />
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'errors-none'}
  <Form>
    <Field.Root name="foo">
      <Field.Control />
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'errors-async-replace'}
  <Form
    errors={asyncErrors}
    onFormSubmit={() => {
      const nextErrors = Object.create(null) as Record<string, string>;
      nextErrors.first = 'First error';
      nextErrors.second = 'Second error';
      Promise.resolve().then(() => {
        asyncErrors = nextErrors;
      });
    }}
  >
    <Field.Root name="first">
      <Field.Control data-testid="first" />
      <Field.Error data-testid="first-error" />
    </Field.Root>
    <Field.Root name="second">
      <Field.Control data-testid="second" />
      <Field.Error data-testid="second-error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'errors-app'}
  <Form
    errors={appErrors}
    onsubmit={(event) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const name = formData.get('name') as string;
      const age = formData.get('age') as string;

      appErrors = {
        ...(name === '' && { name: 'Name is required' }),
        ...(age === '' && { age: 'Age is required' }),
      };
    }}
  >
    <Field.Root name="name">
      <Field.Control data-testid="name" />
      <Field.Error data-testid="name-error" />
    </Field.Root>
    <Field.Root name="age">
      <Field.Control data-testid="age" />
      <Field.Error data-testid="age-error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'errors-first-change-validate'}
  <Form
    errors={firstChangeErrors}
    onsubmit={(event) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const name = formData.get('name') as string;
      if (name === 'abcde') {
        firstChangeErrors = { name: 'submit error' };
      } else {
        firstChangeErrors = {};
      }
    }}
  >
    <Field.Root name="name" {validate}>
      <Field.Control data-testid="name" />
      <Field.Error data-testid="name-error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'errors-invalid-prop-onchange'}
  <Form errors={{ name: 'server error' }}>
    <Field.Root name="name" invalid {validate} validationMode="onChange">
      <Field.Control data-testid="name" />
      <Field.Error data-testid="name-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'errors-invalid-prop-onblur'}
  <Form errors={{ name: 'server error' }}>
    <Field.Root name="name" invalid {validate} validationMode="onBlur">
      <Field.Control data-testid="name" />
      <Field.Error data-testid="name-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'errors-multi-commit'}
  <Form errors={multiErrors}>
    <Field.Root name="a">
      <Switch.Root checked={multiA} onCheckedChange={(v) => (multiA = v)} />
      <Field.Error data-testid="a-error" />
    </Field.Root>
    <Field.Root name="b">
      <Switch.Root checked={multiB} onCheckedChange={(v) => (multiB = v)} />
      <Field.Error data-testid="b-error" />
    </Field.Root>
    <Field.Root name="c">
      <Switch.Root checked={multiC} onCheckedChange={(v) => (multiC = v)} />
      <Field.Error data-testid="c-error" />
    </Field.Root>
    <button
      type="button"
      onclick={() => {
        multiA = true;
        multiB = true;
      }}
    >
      Change both
    </button>
  </Form>
{:else if scenario === 'onformsubmit-valid'}
  <Form {onFormSubmit}>
    <Field.Root name="username">
      <Field.Control defaultValue="alice132" />
    </Field.Root>
    <Field.Root name="quantity">
      <NumberField.Root defaultValue={5}>
        <NumberField.Input />
      </NumberField.Root>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'onformsubmit-invalid'}
  <Form {onFormSubmit}>
    <Field.Root name="username">
      <Field.Control defaultValue="" required />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'invalid-prop-blocks-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="name" invalid {validate} validationMode="onChange">
      <Field.Control data-testid="name" />
      <Field.Error data-testid="name-error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'novalidate-default'}
  <Form data-testid="form" />
{:else if scenario === 'novalidate-false'}
  <Form novalidate={false} data-testid="form" />
{:else if scenario === 'actions-validate-all'}
  <div>
    <Form bind:this={formInstance}>
      <Field.Root name="username">
        <Field.Control defaultValue="" required />
        <Field.Error data-testid="error" />
      </Field.Root>
      <Field.Root name="quantity" validate={() => 'error'}>
        <NumberField.Root defaultValue={5}>
          <NumberField.Input />
        </NumberField.Root>
        <Field.Error data-testid="error" />
      </Field.Root>
      <button type="submit">submit</button>
    </Form>
    <button type="button" onclick={() => formInstance?.validate()}>validate</button>
  </div>
{:else if scenario === 'actions-validate-one'}
  <div>
    <Form bind:this={formInstance}>
      <Field.Root name="username">
        <Field.Control defaultValue="" required />
        <Field.Error data-testid="error" />
      </Field.Root>
      <Field.Root name="quantity" validate={() => 'number field error'}>
        <NumberField.Root defaultValue={5}>
          <NumberField.Input />
        </NumberField.Root>
        <Field.Error data-testid="error" />
      </Field.Root>
      <button type="submit">submit</button>
    </Form>
    <button type="button" onclick={() => formInstance?.validate('quantity')}>validate</button>
  </div>
{:else if scenario === 'actions-replace-registration'}
  <Form bind:this={formInstance}>
    {#if replaceVisible}
      {#key replaceStep}
        <Field.Root name={replaceName} validate={replaceValidate}>
          <Field.Control id={`control-${replaceStep}`} />
        </Field.Root>
      {/key}
    {/if}
  </Form>
  <button type="button" onclick={() => (replaceStep = 1)}>Rename</button>
  <button type="button" onclick={() => (replaceStep = 2)}>Unmount</button>
  <button type="button" onclick={() => (replaceStep = 3)}>Replace</button>
  <button type="button" onclick={() => formInstance?.validate('initial')}>Validate initial</button>
  <button type="button" onclick={() => formInstance?.validate('current')}>Validate current</button>
{/if}
