<script lang="ts">
  import { Checkbox } from '../../../checkbox/index.js';
  import { CheckboxGroup } from '../../../checkbox-group/index.js';
  import { Field, type FieldValidityState } from '../../index.js';
  import { Form } from '../../../form/index.js';
  import { NumberField } from '../../../number-field/index.js';
  import { Radio } from '../../../radio/index.js';
  import { RadioGroup } from '../../../radio-group/index.js';
  import { Select } from '../../../select/index.js';
  import { Slider } from '../../../slider/index.js';
  import { Switch } from '../../../switch/index.js';
  import type { BaseUIEvent } from '../../../types/index.js';
  import ReadCommitHelper from './ReadCommitHelper.svelte';

  let {
    scenario,
    validate,
    validationMode = 'onSubmit',
    onSubmit,
    onFormSubmit,
    onValidity,
    onCommit,
  }: {
    scenario:
      | 'not-in-form'
      | 'after-native'
      | 'valid-empty-result'
      | 'async-pending-neutral'
      | 'async-retire-valid'
      | 'async-keep-error'
      | 'async-retire-stale-native'
      | 'async-keep-native-failure'
      | 'async-retire-onsubmit'
      | 'void-validators'
      | 'aria-invalid-after-validate'
      | 'all-form-values'
      | 'unmounted-excluded'
      | 'swap-field-aware-controls'
      | 'clear-field-name-group'
      | 'control-name-form-values'
      | 'control-name-changes'
      | 'root-name-removed-fallback'
      | 'numberfield-name-changes'
      | 'mode-onsubmit'
      | 'mode-onsubmit-revalidate'
      | 'mode-onchange'
      | 'mode-onblur'
      | 'mode-onblur-required'
      | 'mode-onblur-suppressed-validity'
      | 'mode-onblur-async'
      | 'mode-onblur-style-hooks'
      | 'mode-onblur-reval-missing'
      | 'mode-onblur-reval-email'
      | 'mode-onblur-reval-type-to-missing'
      | 'mode-onblur-reval-defer-type'
      | 'mode-onblur-computed-type'
      | 'debounce-control'
      | 'debounce-checkbox'
      | 'debounce-radiogroup'
      | 'debounce-unmount'
      | 'debounce-superseded-async'
      | 'debounce-inflight-unmount'
      | 'debounce-reject-keeps-error'
      | 'debounce-takeover-switch'
      | 'debounce-first-reg'
      | 'custom-validity-submit'
      | 'custom-validity-onchange'
      | 'custom-validity-reval'
      | 'custom-validity-defer-native'
      | 'custom-validity-clears-own'
      | 'custom-validity-restores'
      | 'custom-validity-disabled-input'
      | 'custom-validity-no-adopt-native'
      | 'custom-validity-other-radio'
      | 'custom-validity-barred-ignore'
      | 'custom-validity-barred-no-write';
    validate?: (value: unknown, formValues?: Record<string, any>) => any;
    validationMode?: 'onSubmit' | 'onBlur' | 'onChange';
    onSubmit?: (event: BaseUIEvent<SubmitEvent>) => void;
    onFormSubmit?: (values: Record<string, any>) => void;
    onValidity?: (state: FieldValidityState) => void;
    onCommit?: (commit: (value: unknown) => Promise<void> | void) => void;
  } = $props();

  let showInput1 = $state(true);
  let showSlider = $state(false);
  let groupName = $state<string | undefined>('fruits');
  let controlName = $state<string | undefined>('email');
  let rootName = $state<string | undefined>('rootEmail');
  let numberName = $state<string | undefined>('quantity');
  let mounted = $state(true);
  let showSwitch = $state(false);
  let controlDisabled = $state(false);
  let failing = $state(true);
  let readOnly = $state(true);
  let fieldInstance = $state<{ validate: () => void } | null>(null);

  function captureValidity(state: FieldValidityState): string {
    onValidity?.(state);
    return '';
  }
</script>

{#if scenario === 'not-in-form'}
  <Field.Root {validate}>
    <Field.Control />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'after-native'}
  <Form>
    <Field.Root validate={(val) => (val === 'ab' ? 'custom error' : null)}>
      <Field.Control required />
      <Field.Error match="valueMissing">value missing</Field.Error>
      <Field.Error match="customError" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'valid-empty-result'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="field" validationMode="onChange" {validate}>
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'async-pending-neutral'}
  <Form onsubmit={(event) => event.preventDefault()}>
    <Field.Root data-testid="root" name="username" {validationMode} {validate}>
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'async-retire-valid'}
  <Field.Root data-testid="root" {validationMode} {validate}>
    <Field.Control data-testid="control" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'async-keep-error'}
  <Form onsubmit={onSubmit}>
    <Field.Root data-testid="root" name="username" {validationMode} {validate}>
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'async-retire-stale-native'}
  <Form onsubmit={onSubmit}>
    <Field.Root data-testid="root" name="email" validationMode="onChange" {validate}>
      <Field.Control data-testid="control" type="email" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'async-keep-native-failure'}
  <Form onsubmit={onSubmit}>
    <Field.Root data-testid="root" name="username" {validationMode} {validate}>
      <Field.Control data-testid="control" required />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'async-retire-onsubmit'}
  <Form onsubmit={onSubmit}>
    <Field.Root data-testid="root" name="username" {validate}>
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'void-validators'}
  <Field.Root data-testid="sync" validate={() => {}} />
  <Field.Root data-testid="async" validate={async () => {}} />
{:else if scenario === 'aria-invalid-after-validate'}
  <Form>
    <Field.Root validate={() => 'error'}>
      <Field.Control />
      <Field.Error />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'all-form-values'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="checkbox">
      <Checkbox.Root defaultChecked />
    </Field.Root>

    <Field.Root name="checkbox-group">
      <CheckboxGroup defaultValue={['apple', 'banana']}>
        <Field.Item>
          <Checkbox.Root value="apple" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="banana" />
        </Field.Item>
      </CheckboxGroup>
    </Field.Root>

    <Field.Root name="input" {validate}>
      <Field.Control data-testid="input" type="url" defaultValue="https://base-ui.com" />
    </Field.Root>

    <Field.Root name="number-field">
      <NumberField.Root defaultValue={13}>
        <NumberField.Input />
      </NumberField.Root>
    </Field.Root>

    <Field.Root name="radio-group">
      <RadioGroup defaultValue="cats">
        <Radio.Root value="cats" />
      </RadioGroup>
    </Field.Root>

    <Field.Root name="select">
      <Select.Root defaultValue="sans">
        <Select.Trigger />
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.Item value="sans">Sans</Select.Item>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </Field.Root>

    <Field.Root name="slider">
      <Slider.Root defaultValue={12}>
        <Slider.Control />
      </Slider.Root>
    </Field.Root>

    <Field.Root name="range-slider">
      <Slider.Root defaultValue={[25, 70]}>
        <Slider.Control />
      </Slider.Root>
    </Field.Root>

    <Field.Root name="switch">
      <Switch.Root defaultChecked={false} />
    </Field.Root>

    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'unmounted-excluded'}
  <Form onsubmit={onSubmit}>
    <input type="checkbox" checked={showInput1} onchange={() => (showInput1 = !showInput1)} />
    {#if showInput1}
      <Field.Root name="input1">
        <Field.Control defaultValue="one" />
      </Field.Root>
    {/if}
    <Field.Root name="input2" {validate}>
      <Field.Control defaultValue="two" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'swap-field-aware-controls'}
  <Form {onFormSubmit}>
    <Field.Root name="value">
      {#if showSlider}
        <Slider.Root defaultValue={12}>
          <Slider.Control />
        </Slider.Root>
      {:else}
        <Select.Root defaultValue="sans">
          <Select.Trigger />
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.Item value="sans">Sans</Select.Item>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      {/if}
    </Field.Root>
    <button type="button" onclick={() => (showSlider = true)}>Toggle</button>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'clear-field-name-group'}
  <Form {onFormSubmit}>
    <Field.Root name={groupName}>
      <CheckboxGroup defaultValue={['apple']}>
        <Field.Item>
          <Checkbox.Root value="apple" />
        </Field.Item>
        <Field.Item>
          <Checkbox.Root value="banana" />
        </Field.Item>
      </CheckboxGroup>
    </Field.Root>
    <button type="button" onclick={() => (groupName = undefined)}>Clear name</button>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'control-name-form-values'}
  <Form {onFormSubmit}>
    <Field.Root>
      <Field.Control name="email" defaultValue="one@example.com" />
    </Field.Root>
    <Field.Root name="confirmEmail" {validate}>
      <Field.Control defaultValue="one@example.com" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'control-name-changes'}
  <Form {onFormSubmit}>
    <Field.Root>
      <Field.Control name={controlName} defaultValue="one@example.com" />
    </Field.Root>
    <button type="button" onclick={() => (controlName = 'alternateEmail')}>Change name</button>
    <button type="button" onclick={() => (controlName = undefined)}>Clear name</button>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'root-name-removed-fallback'}
  <Form errors={{ email: 'Email is already taken' }}>
    <Field.Root name={rootName}>
      <Field.Control name="email" />
      <Field.Error data-testid="default-error" />
    </Field.Root>
    <button type="button" onclick={() => (rootName = undefined)}>Clear root name</button>
  </Form>
{:else if scenario === 'numberfield-name-changes'}
  <Form {onFormSubmit}>
    <Field.Root>
      <NumberField.Root name={numberName} defaultValue={13}>
        <NumberField.Input />
      </NumberField.Root>
    </Field.Root>
    <button type="button" onclick={() => (numberName = 'amount')}>Change name</button>
    <button type="button" onclick={() => (numberName = undefined)}>Clear name</button>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'mode-onsubmit'}
  <Form>
    <Field.Root validate={() => 'error'}>
      <Field.Control />
      <Field.Error />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'mode-onsubmit-revalidate'}
  <Form>
    <Field.Root>
      <Field.Control type="url" required defaultValue="" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'mode-onchange'}
  <Field.Root
    validationMode="onChange"
    validate={(value) => ((value as string).length < 3 ? 'error' : null)}
  >
    <Field.Control />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'mode-onblur'}
  <Field.Root
    validationMode="onBlur"
    validate={(value) => ((value as string).length < 3 ? 'error' : null)}
  >
    <Field.Control />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'mode-onblur-required'}
  <Field.Root validationMode="onBlur">
    <Field.Control data-testid="control" required />
  </Field.Root>
{:else if scenario === 'mode-onblur-suppressed-validity'}
  <Field.Root validationMode="onBlur">
    <Field.Control data-testid="control" required />
    <Field.Validity>
      {#snippet children(validity)}
        {captureValidity(validity)}
      {/snippet}
    </Field.Validity>
  </Field.Root>
{:else if scenario === 'mode-onblur-async'}
  <Field.Root {validationMode} {validate}>
    <Field.Control />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'mode-onblur-style-hooks'}
  <Field.Root validationMode="onBlur">
    <Field.Label data-testid="label">Label</Field.Label>
    <Field.Description data-testid="description">Description</Field.Description>
    <Field.Error data-testid="error" />
    <Field.Control data-testid="control" required />
  </Field.Root>
{:else if scenario === 'mode-onblur-reval-missing'}
  <Field.Root validationMode="onBlur">
    <Field.Control required />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'mode-onblur-reval-email'}
  <Field.Root validationMode="onBlur">
    <Field.Control type="email" required />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'mode-onblur-reval-type-to-missing'}
  <Field.Root validationMode="onBlur">
    <Field.Control type="email" required data-testid="control" />
    <Field.Error match="typeMismatch" data-testid="type-error">Invalid email</Field.Error>
    <Field.Error match="valueMissing" data-testid="required-error">Required</Field.Error>
  </Field.Root>
{:else if scenario === 'mode-onblur-reval-defer-type'}
  <Field.Root validationMode="onBlur">
    <Field.Control type="email" required data-testid="control" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'mode-onblur-computed-type'}
  <Field.Root validationMode="onBlur">
    <Field.Control data-testid="control" type="email" defaultValue="not_an_email@" />
  </Field.Root>
{:else if scenario === 'debounce-control'}
  <Field.Root
    validationDebounceTime={100}
    validationMode="onChange"
    validate={validate ?? ((value) => ((value as string).length < 3 ? 'error' : null))}
  >
    <Field.Control />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'debounce-checkbox'}
  <Field.Root validationDebounceTime={100} validationMode="onChange" {validate}>
    <Checkbox.Root />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'debounce-radiogroup'}
  <Field.Root validationDebounceTime={100} validationMode="onChange" {validate}>
    <RadioGroup>
      <Radio.Root value="a" data-testid="item-a" />
      <Radio.Root value="b" data-testid="item-b" />
    </RadioGroup>
    <Field.Error />
  </Field.Root>
{:else if scenario === 'debounce-unmount'}
  <div>
    <Field.Root
      data-testid="root"
      validationDebounceTime={100}
      validationMode="onChange"
      {validate}
    >
      {#if mounted}
        <Field.Control data-testid="control" />
      {/if}
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => (mounted = false)}>unmount</button>
  </div>
{:else if scenario === 'debounce-superseded-async'}
  <Field.Root validationDebounceTime={100} validationMode="onChange" {validate}>
    <Field.Control />
    <Field.Error />
  </Field.Root>
{:else if scenario === 'debounce-inflight-unmount'}
  <div>
    <Field.Root data-testid="root" validationMode="onChange" {validate}>
      {#if mounted}
        <Field.Control data-testid="control" />
      {/if}
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => (mounted = false)}>unmount</button>
  </div>
{:else if scenario === 'debounce-reject-keeps-error'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="username" validationMode="onBlur" {validate}>
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
      {#if onCommit}
        <ReadCommitHelper {onCommit} />
      {/if}
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'debounce-takeover-switch'}
  <div>
    <Field.Root
      data-testid="root"
      validationDebounceTime={100}
      validationMode="onChange"
      {validate}
    >
      <Field.Control data-testid="control" />
      {#if showSwitch}
        <Switch.Root />
      {/if}
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => (showSwitch = true)}>add switch</button>
  </div>
{:else if scenario === 'debounce-first-reg'}
  <Field.Root
    data-testid="root"
    validationDebounceTime={100}
    validationMode="onChange"
    {validate}
  >
    <Field.Control data-testid="control" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'custom-validity-submit'}
  <Form {onFormSubmit}>
    <Field.Root name="external">
      <Field.Control data-testid="control" />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'custom-validity-onchange'}
  <Field.Root validationMode="onChange">
    <Field.Control data-testid="control" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'custom-validity-reval'}
  <Field.Root validationMode="onBlur">
    <Field.Control data-testid="control" required />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'custom-validity-defer-native'}
  <Field.Root name="field" validationMode="onBlur">
    <Field.Control type="email" required />
    <Field.Error match="typeMismatch" data-testid="type-mismatch">invalid email</Field.Error>
    <Field.Validity>
      {#snippet children(validity)}
        {captureValidity(validity)}
      {/snippet}
    </Field.Validity>
  </Field.Root>
{:else if scenario === 'custom-validity-clears-own'}
  <Field.Root
    validationMode="onChange"
    validate={(value) => (value === 'bad' ? 'custom error\r\nmore' : null)}
  >
    <Field.Control data-testid="control" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'custom-validity-restores'}
  <Field.Root
    validationMode="onChange"
    validate={(value) => (value === 'bad' ? 'custom error' : null)}
  >
    <Field.Control data-testid="control" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'custom-validity-disabled-input'}
  <div>
    <Field.Root bind:this={fieldInstance} validate={() => (failing ? 'custom error' : null)}>
      <Field.Control data-testid="control" disabled={controlDisabled} />
    </Field.Root>
    <button type="button" onclick={() => fieldInstance?.validate()}>validate</button>
    <button type="button" onclick={() => (controlDisabled = !controlDisabled)}>
      toggle disabled
    </button>
    <button type="button" onclick={() => (failing = false)}>pass</button>
  </div>
{:else if scenario === 'custom-validity-no-adopt-native'}
  <Field.Root
    validationMode="onChange"
    validate={(value) => (value === 'bad' ? 'custom error' : null)}
  >
    <Field.Control data-testid="control" type="email" />
  </Field.Root>
{:else if scenario === 'custom-validity-other-radio'}
  <div>
    <Field.Root
      bind:this={fieldInstance}
      validationMode="onBlur"
      validate={(value) => (value === 'cats' ? 'custom error' : null)}
    >
      <RadioGroup defaultValue="cats">
        <Radio.Root value="cats" data-testid="cats" />
        <Radio.Root value="dogs" data-testid="dogs" />
      </RadioGroup>
      <Field.Validity>
        {#snippet children(validity)}
          {captureValidity(validity)}
        {/snippet}
      </Field.Validity>
    </Field.Root>
    <button type="button" onclick={() => fieldInstance?.validate()}>validate</button>
  </div>
{:else if scenario === 'custom-validity-barred-ignore'}
  <Form {onFormSubmit}>
    <Field.Root name="field" validationMode="onChange">
      <Field.Control data-testid="control" readonly />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'custom-validity-barred-no-write'}
  <div>
    <Field.Root validationMode="onChange" validate={() => 'custom error'}>
      <Field.Control data-testid="control" readonly={readOnly} />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => (readOnly = false)}>make editable</button>
  </div>
{/if}
