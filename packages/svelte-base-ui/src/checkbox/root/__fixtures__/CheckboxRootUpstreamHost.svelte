<script lang="ts">
  import { untrack } from 'svelte';
  import { Checkbox, type CheckboxRootProps } from '../../index.js';
  import { CheckboxGroup } from '../../../checkbox-group/index.js';
  import { Field } from '../../../field/index.js';
  import { Form } from '../../../form/index.js';

  export type CheckboxScenario =
    | 'id-test-case'
    | 'parent-click'
    | 'imperative-attach'
    | 'controlled-toggle'
    | 'readonly-wrapping-label'
    | 'indeterminate-controlled-checked'
    | 'indeterminate-style-hooks'
    | 'indeterminate-grouped-parent'
    | 'style-hooks'
    | 'wrapping-label'
    | 'explicit-label'
    | 'native-button-label'
    | 'empty-id-field-fallback'
    | 'valueless-child-in-parent-group'
    | 'valueless-native-button-in-parent-group'
    | 'form-native-validation'
    | 'form-external-errors'
    | 'form-submit-field'
    | 'form-enter-submit'
    | 'form-enter-consumer-prevent'
    | 'form-enter-ancestor-prevent'
    | 'form-enter-readonly'
    | 'form-enter-native-button'
    | 'form-enter-no-submitter'
    | 'form-enter-disabled-submitter'
    | 'form-external'
    | 'form-external-enter'
    | 'form-external-unchecked'
    | 'form-custom-value'
    | 'form-native-comparison'
    | 'form-unchecked-value'
    | 'form-disabled-unchecked'
    | 'form-custom-unchecked-value'
    | 'field-disabled'
    | 'field-name'
    | 'field-basic'
    | 'field-default-checked'
    | 'field-remount-unchecked'
    | 'field-group-filled'
    | 'field-disabled-checkbox'
    | 'field-focused-without-blur'
    | 'field-focus-on-mount'
    | 'field-invalid'
    | 'field-valid'
    | 'field-validation-on-submit'
    | 'field-validation-on-change'
    | 'field-validate-once'
    | 'field-revalidate-external'
    | 'field-validation-on-blur'
    | 'field-label-explicit'
    | 'field-label-implicit'
    | 'field-description'
    | 'sibling-label'
    | 'dynamic-id-labels'
    | 'prefer-aria-label'
    | 'blank-aria-label'
    | 'dynamic-label'
    | 'native-button';

  export interface CheckboxRootUpstreamHostProps {
    scenario: CheckboxScenario;
    checkboxId?: string | undefined;
    checkboxKey?: string | undefined;
    nativeButton?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    defaultChecked?: boolean;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    ariaLabel?: string | undefined;
    labelType?: 'native' | 'Field.Label';
    showLabel?: boolean;
    onclick?: CheckboxRootProps['onclick'];
    onkeydown?: CheckboxRootProps['onkeydown'];
    onParentClick?: () => void;
    onSubmit?: (event: SubmitEvent) => void;
    onNativeSubmit?: (event: SubmitEvent) => void;
    onSubmitClick?: () => void;
    onFormKeyDown?: (event: KeyboardEvent) => void;
    validate?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
  }

  let {
    scenario,
    checkboxId,
    checkboxKey = 'default',
    nativeButton = false,
    disabled = false,
    readOnly = false,
    required = false,
    defaultChecked = false,
    firstMounted = true,
    firstDisabled = false,
    ariaLabel,
    labelType = 'native',
    showLabel = true,
    onclick,
    onkeydown,
    onParentClick,
    onSubmit,
    onNativeSubmit,
    onSubmitClick,
    onFormKeyDown,
    validate,
  }: CheckboxRootUpstreamHostProps = $props();

  let controlledChecked = $state(false);
  let indeterminateChecked = $state(false);
  let remountUnchecked = $state(false);
  let externalChecked = $state(false);
  let dynamicId = $state('checkbox-input-a');
  let mountFocusRef = $state<HTMLElement | null | undefined>(null);

  $effect(() => {
    if (untrack(() => scenario === 'field-focus-on-mount') && mountFocusRef) {
      mountFocusRef.focus();
    }
  });

  const imperativeAttach = (element: HTMLElement) => {
    element.focus();
    element.blur();
    element.click();
  };
</script>

{#snippet buttonRender(props: Record<string, any>)}
  <button {...props}></button>
{/snippet}

{#snippet imperativeRender(props: Record<string, any>)}
  <span {...props} {@attach imperativeAttach}></span>
{/snippet}

{#if scenario === 'id-test-case'}
  <Field.Root>
    <Field.Label data-testid="label">Label</Field.Label>
    {#key checkboxKey}
      <Checkbox.Root
        id={checkboxId}
        {nativeButton}
        render={nativeButton ? buttonRender : undefined}
      />
    {/key}
  </Field.Root>
{:else if scenario === 'parent-click'}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onclick={onParentClick}>
    <Checkbox.Root
      {nativeButton}
      render={nativeButton ? buttonRender : undefined}
      data-testid="checkbox"
      {onclick}
    />
  </div>
{:else if scenario === 'imperative-attach'}
  <Checkbox.Root render={imperativeRender} />
{:else if scenario === 'controlled-toggle'}
  <div>
    <button type="button" onclick={() => (controlledChecked = !controlledChecked)}>Toggle</button>
    <Checkbox.Root checked={controlledChecked} />
  </div>
{:else if scenario === 'readonly-wrapping-label'}
  <label data-testid="label">
    <Checkbox.Root readOnly />
  </label>
{:else if scenario === 'indeterminate-controlled-checked'}
  <Checkbox.Root
    data-testid="button"
    indeterminate
    checked={indeterminateChecked}
    onCheckedChange={(next) => (indeterminateChecked = next)}
  />
{:else if scenario === 'indeterminate-style-hooks'}
  <Checkbox.Root indeterminate>
    <Checkbox.Indicator data-testid="indicator" />
  </Checkbox.Root>
{:else if scenario === 'indeterminate-grouped-parent'}
  <CheckboxGroup value={[]} allValues={['one']}>
    <Checkbox.Root parent indeterminate data-testid="parent" />
    <Checkbox.Root value="one" />
  </CheckboxGroup>
{:else if scenario === 'style-hooks'}
  <Checkbox.Root {defaultChecked} {disabled} {readOnly} {required}>
    <Checkbox.Indicator />
  </Checkbox.Root>
{:else if scenario === 'wrapping-label'}
  <label data-testid="label">
    <Checkbox.Root />
    Toggle
  </label>
{:else if scenario === 'explicit-label'}
  <div>
    <label data-testid="label" for="myCheckbox">Toggle</label>
    <Checkbox.Root id="myCheckbox" />
  </div>
{:else if scenario === 'native-button-label'}
  <div>
    <label data-testid="label" for="myCheckbox">Toggle</label>
    <Checkbox.Root id="myCheckbox" nativeButton render={buttonRender} />
  </div>
{:else if scenario === 'empty-id-field-fallback'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    <Checkbox.Root id="" />
  </Field.Root>
{:else if scenario === 'valueless-child-in-parent-group'}
  <CheckboxGroup allValues={['one']}>
    <Checkbox.Root />
  </CheckboxGroup>
{:else if scenario === 'valueless-native-button-in-parent-group'}
  <CheckboxGroup allValues={['one']}>
    <Checkbox.Root nativeButton render={buttonRender} />
  </CheckboxGroup>
{:else if scenario === 'form-native-validation'}
  <Form>
    <Field.Root name="test" data-testid="field">
      <Checkbox.Root required />
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-external-errors'}
  <Form errors={{ test: 'test' }}>
    <Field.Root name="test" data-testid="field">
      <Checkbox.Root data-testid="checkbox" />
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'form-submit-field'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-enter-submit'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root />
    </Field.Root>
    <button id="submit-button" type="submit" onclick={onSubmitClick}>Submit</button>
  </Form>
{:else if scenario === 'form-enter-consumer-prevent'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root {onkeydown} />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-enter-ancestor-prevent'}
  <Form onsubmit={onSubmit} onkeydown={onFormKeyDown}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-enter-readonly'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root readOnly />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-enter-native-button'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root render={buttonRender} nativeButton />
    </Field.Root>
    <button type="submit" onclick={onSubmitClick}>Submit</button>
  </Form>
{:else if scenario === 'form-enter-no-submitter'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root />
    </Field.Root>
  </Form>
{:else if scenario === 'form-enter-disabled-submitter'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root />
    </Field.Root>
    <button type="submit" disabled>Disabled</button>
    <button type="submit">Enabled</button>
  </Form>
{:else if scenario === 'form-external'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Checkbox.Root name="test-checkbox" form="external-form" />
{:else if scenario === 'form-external-enter'}
  <Checkbox.Root name="test-checkbox" form="external-form" />
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'form-external-unchecked'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Checkbox.Root name="test-checkbox" form="external-form" uncheckedValue="off" />
{:else if scenario === 'form-custom-value'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root value="test-value" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-native-comparison'}
  <form onsubmit={onNativeSubmit}>
    <input type="checkbox" name="native" />
    <button type="submit">Submit Native</button>
  </form>
  <Form onsubmit={onSubmit}>
    <Field.Root name="custom">
      <Checkbox.Root />
    </Field.Root>
    <button type="submit">Submit Custom</button>
  </Form>
{:else if scenario === 'form-unchecked-value'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root uncheckedValue="off" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-disabled-unchecked'}
  <form onsubmit={onSubmit}>
    <Checkbox.Root name="test-checkbox" uncheckedValue="off" disabled />
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'form-custom-unchecked-value'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-checkbox">
      <Checkbox.Root uncheckedValue="false" value="true" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'field-disabled'}
  <Field.Root disabled>
    <Checkbox.Root />
  </Field.Root>
{:else if scenario === 'field-name'}
  <Field.Root name="field-checkbox">
    <Checkbox.Root />
  </Field.Root>
{:else if scenario === 'field-basic'}
  <Field.Root>
    <Checkbox.Root data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-default-checked'}
  <Field.Root>
    <Checkbox.Root data-testid="button" defaultChecked />
  </Field.Root>
{:else if scenario === 'field-remount-unchecked'}
  <Field.Root data-testid="root">
    {#key String(remountUnchecked)}
      <Checkbox.Root checked={!remountUnchecked} onCheckedChange={() => {}} />
    {/key}
    <button type="button" onclick={() => (remountUnchecked = true)}>clear</button>
  </Field.Root>
{:else if scenario === 'field-group-filled'}
  <Field.Root>
    <CheckboxGroup defaultValue={['1', '2']}>
      <Checkbox.Root name="1" data-testid="button-1" />
      <Checkbox.Root name="2" data-testid="button-2" />
    </CheckboxGroup>
  </Field.Root>
{:else if scenario === 'field-disabled-checkbox'}
  <Field.Root>
    <Checkbox.Root disabled data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-focused-without-blur'}
  <Field.Root data-testid="root">
    {#if firstMounted}
      <Checkbox.Root data-testid="first" disabled={firstDisabled} />
    {/if}
  </Field.Root>
{:else if scenario === 'field-focus-on-mount'}
  <Field.Root data-testid="root">
    <Checkbox.Root bind:ref={mountFocusRef} />
  </Field.Root>
{:else if scenario === 'field-invalid'}
  <Field.Root invalid>
    <Checkbox.Root data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-valid'}
  <Field.Root validationMode="onBlur">
    <Checkbox.Root data-testid="button" required />
  </Field.Root>
{:else if scenario === 'field-validation-on-submit'}
  <Form>
    <Field.Root>
      <Checkbox.Root required />
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validation-on-change'}
  <Field.Root
    validationMode="onChange"
    validate={(value) => {
      const checked = value as boolean;
      return checked ? 'error' : null;
    }}
  >
    <Checkbox.Root data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-validate-once'}
  <Field.Root validationMode="onChange" {validate}>
    <Checkbox.Root />
  </Field.Root>
{:else if scenario === 'field-revalidate-external'}
  <Field.Root validationMode="onChange" {validate} name="terms">
    <Checkbox.Root
      data-testid="button"
      checked={externalChecked}
      onCheckedChange={(next) => (externalChecked = next)}
    />
  </Field.Root>
  <button type="button" onclick={() => (externalChecked = !externalChecked)}>
    Toggle externally
  </button>
{:else if scenario === 'field-validation-on-blur'}
  <Field.Root
    validationMode="onBlur"
    validate={(value) => {
      const checked = value as boolean;
      return checked ? 'error' : null;
    }}
  >
    <Checkbox.Root data-testid="button" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'field-label-explicit'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    <Checkbox.Root />
  </Field.Root>
{:else if scenario === 'field-label-implicit'}
  <Field.Root>
    <Field.Label data-testid="label">
      <Checkbox.Root />
      OK
    </Field.Label>
  </Field.Root>
{:else if scenario === 'field-description'}
  <Field.Root>
    <Checkbox.Root data-testid="button" aria-describedby="external-description" />
    <Field.Description data-testid="description" />
  </Field.Root>
{:else if scenario === 'sibling-label'}
  <div>
    <label for="checkbox-input">Label</label>
    <Checkbox.Root id="checkbox-input" />
  </div>
{:else if scenario === 'dynamic-id-labels'}
  <label for="checkbox-input-a">Label A</label>
  <label for="checkbox-input-b">Label B</label>
  <Checkbox.Root id={dynamicId} />
  <button type="button" onclick={() => (dynamicId = 'checkbox-input-b')}>Toggle</button>
{:else if scenario === 'prefer-aria-label'}
  <label>
    <Checkbox.Root aria-label="lease.pdf" />
    lease.pdf
  </label>
  <Field.Root>
    <Field.Label>
      <Checkbox.Root aria-label="notes.txt" />
      notes.txt
    </Field.Label>
  </Field.Root>
{:else if scenario === 'blank-aria-label'}
  <label>
    <Checkbox.Root aria-label={ariaLabel} />
    Native label
  </label>
  <Field.Root>
    <Field.Label>
      <Checkbox.Root aria-label={ariaLabel} />
      Field label
    </Field.Label>
  </Field.Root>
  <label for="blank-aria-label">Sibling label</label>
  <Checkbox.Root id="blank-aria-label" aria-label={ariaLabel} />
{:else if scenario === 'dynamic-label'}
  <Field.Root>
    {#if showLabel}
      {#if labelType === 'native'}
        <label for="dynamic-label">Associated label</label>
      {:else}
        <Field.Label>Associated label</Field.Label>
      {/if}
    {/if}
    <Checkbox.Root id="dynamic-label" aria-label={ariaLabel} />
  </Field.Root>
{:else if scenario === 'native-button'}
  <Checkbox.Root render={buttonRender} nativeButton />
{/if}
