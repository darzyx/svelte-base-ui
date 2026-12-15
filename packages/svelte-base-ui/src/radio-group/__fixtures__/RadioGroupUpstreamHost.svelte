<script lang="ts">
  import { RadioGroup, type RadioGroupChangeEventDetails } from '../index.js';
  import { Radio } from '../../radio/index.js';
  import { Field } from '../../field/index.js';
  import { Fieldset } from '../../fieldset/index.js';
  import { Form } from '../../form/index.js';
  import { DirectionProvider } from '../../direction-provider/index.js';

  export type RadioGroupScenario =
    | 'on-value-change-single'
    | 'cancel-in-field'
    | 'cancel-arrow-in-field'
    | 'disabled-true'
    | 'disabled-click'
    | 'readonly-click'
    | 'underlying-input'
    | 'style-hooks'
    | 'name-on-input'
    | 'input-ref-checked'
    | 'input-ref-effect'
    | 'input-ref-lifecycle'
    | 'input-ref-disabled-then-enabled'
    | 'input-ref-skip-disabled'
    | 'input-ref-native-button-wrapper'
    | 'input-ref-keep-first-on-clear'
    | 'input-ref-detach-first-unmount'
    | 'input-ref-detach-selected-unmount'
    | 'browser-null-when-unselected-submit'
    | 'browser-null-in-form-data'
    | 'browser-selected-in-form-data'
    | 'auto-select-on-nav'
    | 'ignored-arrow-refocus'
    | 'arrow-nav-direction'
    | 'arrow-nav-shift-direction'
    | 'item-removal-tabstop'
    | 'style-hooks-toggle'
    | 'no-forward-value'
    | 'initial-tabindex'
    | 'native-label-implicit'
    | 'native-label-explicit'
    | 'field-name'
    | 'field-focused-groups'
    | 'field-focused-move-then-unmount'
    | 'field-focused-radio-unmount'
    | 'field-focused-disabled-radio'
    | 'field-focused-disabled-while-focused'
    | 'field-focused-field-item-disabled'
    | 'field-root-disabled'
    | 'field-root-name'
    | 'field-root-revalidate-external'
    | 'field-label-implicit'
    | 'field-label-explicit'
    | 'field-description'
    | 'field-validation-on-submit'
    | 'field-validation-on-blur'
    | 'fieldset-input-ref-enable'
    | 'fieldset-legend-label'
    | 'fieldset-label-precedence'
    | 'browser-form-external'
    | 'form-native-validation'
    | 'form-submit-null'
    | 'form-unmount-all-required'
    | 'form-unmount-all-custom-validate'
    | 'form-exclude-disabled-selected'
    | 'form-reenable-selected'
    | 'form-exclude-initially-disabled'
    | 'browser-form-project-enabled'
    | 'browser-form-exclude-fieldset-disabled'
    | 'browser-form-enable-fieldset'
    | 'browser-form-external-form-prop'
    | 'browser-form-portaled-radio'
    | 'form-portaled-group'
    | 'browser-form-disabled-selected-required'
    | 'form-clear-required-on-select'
    | 'form-focus-first-enabled'
    | 'browser-form-focus-after-fieldset-enabled'
    | 'form-clear-external-errors'
    | 'form-error-aria-describedby';

  export interface RadioGroupUpstreamHostProps {
    scenario: RadioGroupScenario;
    direction?: 'ltr' | 'rtl';
    singleDisabled?: boolean;
    showLast?: boolean;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    radioMounted?: boolean;
    radioDisabled?: boolean;
    portalTarget?: HTMLElement | null;
    onValueChange?: (value: any, details: RadioGroupChangeEventDetails) => void;
    onFormSubmit?: (values: Record<string, any>) => void;
    onSubmit?: (event: SubmitEvent) => void;
    onInputRef?: (el: HTMLInputElement | null) => void;
    onEffectInputRefValue?: (val: string | null) => void;
    validate?: (
      value: unknown,
      formValues: Record<string, unknown>,
    ) => string | string[] | null | Promise<string | string[] | null>;
  }

  let {
    scenario,
    direction = 'ltr',
    singleDisabled = false,
    showLast = true,
    firstMounted = true,
    firstDisabled = false,
    radioMounted = true,
    radioDisabled = false,
    portalTarget = null,
    onValueChange,
    onFormSubmit,
    onSubmit,
    onInputRef,
    onEffectInputRefValue,
    validate,
  }: RadioGroupUpstreamHostProps = $props();

  let capturedInputRef = $state<HTMLInputElement | null | undefined>(null);
  let lifecycleVal = $state<string | null>('a');
  let clearVal = $state<string | null>('a');
  let showFirst = $state(true);
  let showSecond = $state(true);
  let externalVal = $state('a');
  let fieldsetDisabled = $state(true);
  let explicitLabel = $state(true);
  let fieldLabelId = $state<'field-label-a' | 'field-label-b'>('field-label-a');
  let showFieldLabel = $state(true);
  let legendId = $state<'legend-a' | 'legend-b'>('legend-a');
  let showLegend = $state(true);
  let mountedRadio = $state(true);
  let radioADisabled = $state(false);
  let allDisabled = $state(true);

  $effect(() => {
    onInputRef?.(capturedInputRef ?? null);
  });

  $effect(() => {
    if (scenario === 'input-ref-effect') {
      onEffectInputRefValue?.(capturedInputRef?.value ?? null);
    }
  });

  function portalTo(target: HTMLElement | null) {
    return (node: HTMLElement) => {
      if (!target) {
        return;
      }
      target.appendChild(node);
      return () => {
        node.remove();
      };
    };
  }
</script>

{#snippet wrappedButtonA(props: Record<string, any>)}
  <label>
    <button {...props} data-testid="radio-a"></button>
    <span>Label A</span>
  </label>
{/snippet}

{#snippet wrappedButtonB(props: Record<string, any>)}
  <label>
    <button {...props} data-testid="radio-b"></button>
    <span>Label B</span>
  </label>
{/snippet}

{#snippet fieldsetAsRadioGroup(props: Record<string, any>)}
  <RadioGroup {...props}>
    <Fieldset.Legend>Legend</Fieldset.Legend>
    <Field.Item>
      <Radio.Root value="a" />
    </Field.Item>
  </RadioGroup>
{/snippet}

{#snippet spanFieldLabel(props: Record<string, any>)}
  <span {...props}>Field label</span>
{/snippet}

{#if scenario === 'on-value-change-single'}
  <RadioGroup {onValueChange}>
    <Radio.Root value="a" data-testid="item" />
  </RadioGroup>
{:else if scenario === 'cancel-in-field'}
  <Field.Root>
    <RadioGroup onValueChange={(_val, eventDetails) => eventDetails.cancel()}>
      <Radio.Root value="a" data-testid="item" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'cancel-arrow-in-field'}
  <Field.Root>
    <RadioGroup onValueChange={(_val, eventDetails) => eventDetails.cancel()}>
      <Radio.Root value="a" data-testid="a" />
      <Radio.Root value="b" data-testid="b" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'disabled-true'}
  <RadioGroup disabled>
    <Radio.Root value="a" />
  </RadioGroup>
{:else if scenario === 'disabled-click'}
  <RadioGroup disabled>
    <Radio.Root value="" data-testid="item" />
  </RadioGroup>
{:else if scenario === 'readonly-click'}
  <RadioGroup readOnly>
    <Radio.Root value="" data-testid="item" />
  </RadioGroup>
{:else if scenario === 'underlying-input'}
  <RadioGroup data-testid="root">
    <Radio.Root value="" data-testid="item" />
  </RadioGroup>
{:else if scenario === 'style-hooks'}
  <RadioGroup defaultValue="1" disabled readOnly required>
    <Radio.Root value="1" data-testid="item">
      <Radio.Indicator data-testid="indicator" />
    </Radio.Root>
  </RadioGroup>
{:else if scenario === 'name-on-input'}
  <RadioGroup name="radio-group">
    <Radio.Root value="a" data-testid="radio" />
  </RadioGroup>
{:else if scenario === 'input-ref-checked'}
  <RadioGroup defaultValue="a" bind:inputRef={capturedInputRef}>
    <Radio.Root value="a" data-testid="radio-a" />
    <Radio.Root value="b" data-testid="radio-b" />
  </RadioGroup>
{:else if scenario === 'input-ref-effect'}
  <RadioGroup defaultValue="a" bind:inputRef={capturedInputRef}>
    <Radio.Root value="a" />
    <Radio.Root value="b" />
  </RadioGroup>
{:else if scenario === 'input-ref-lifecycle'}
  <RadioGroup
    value={lifecycleVal}
    onValueChange={(v) => (lifecycleVal = v)}
    bind:inputRef={
      () => capturedInputRef,
      (v) => {
        capturedInputRef = v;
        onInputRef?.(v ?? null);
      }
    }
  >
    <Radio.Root value="a" data-testid="radio-a" />
    <Radio.Root value="b" data-testid="radio-b" />
  </RadioGroup>
  <button type="button" onclick={() => (lifecycleVal = null)}>Clear</button>
{:else if scenario === 'input-ref-disabled-then-enabled'}
  <RadioGroup bind:inputRef={capturedInputRef}>
    {#if radioMounted}
      <Radio.Root value="a" disabled={radioDisabled} />
    {/if}
  </RadioGroup>
{:else if scenario === 'input-ref-skip-disabled'}
  <RadioGroup bind:inputRef={capturedInputRef}>
    <Radio.Root value="a" disabled data-testid="radio-a" />
    <Radio.Root value="b" data-testid="radio-b" />
  </RadioGroup>
{:else if scenario === 'input-ref-native-button-wrapper'}
  <RadioGroup bind:inputRef={capturedInputRef}>
    <Radio.Root nativeButton value="a" render={wrappedButtonA} />
    <Radio.Root nativeButton value="b" render={wrappedButtonB} />
  </RadioGroup>
{:else if scenario === 'input-ref-keep-first-on-clear'}
  <RadioGroup value={clearVal} bind:inputRef={capturedInputRef}>
    <Radio.Root value="a" data-testid="radio-a" />
    <Radio.Root value="b" data-testid="radio-b" />
  </RadioGroup>
  <button type="button" onclick={() => (clearVal = null)}>Clear</button>
{:else if scenario === 'input-ref-detach-first-unmount'}
  <RadioGroup bind:inputRef={capturedInputRef}>
    {#if showFirst}
      <Radio.Root value="a" data-testid="radio-a" />
    {/if}
    <Radio.Root value="b" data-testid="radio-b" />
  </RadioGroup>
  <button type="button" onclick={() => (showFirst = false)}>Remove first</button>
{:else if scenario === 'input-ref-detach-selected-unmount'}
  <RadioGroup bind:inputRef={capturedInputRef}>
    <Radio.Root value="a" data-testid="radio-a" />
    {#if showSecond}
      <Radio.Root value="b" data-testid="radio-b" />
    {/if}
  </RadioGroup>
  <button type="button" onclick={() => (showSecond = false)}>Remove second</button>
{:else if scenario === 'browser-null-when-unselected-submit'}
  <form onsubmit={onSubmit}>
    <RadioGroup name="test-group">
      <Radio.Root value="option-a" />
      <Radio.Root value="option-b" />
    </RadioGroup>
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'browser-null-in-form-data'}
  <form data-testid="form">
    <RadioGroup name="group">
      <Radio.Root value="a" />
      <Radio.Root value="b" />
      <Radio.Root value="c" />
    </RadioGroup>
  </form>
{:else if scenario === 'browser-selected-in-form-data'}
  <form data-testid="form">
    <RadioGroup name="group">
      <Radio.Root value="a" data-testid="radio-a" />
      <Radio.Root value="b" />
      <Radio.Root value="c" />
    </RadioGroup>
  </form>
{:else if scenario === 'auto-select-on-nav'}
  <Field.Root>
    <RadioGroup>
      <Radio.Root value="a" data-testid="a" />
      <Radio.Root value="b" data-testid="b" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'ignored-arrow-refocus'}
  <RadioGroup {onValueChange}>
    <Radio.Root value="a" aria-label="A" />
    <Radio.Root value="b" aria-label="B" disabled={singleDisabled} />
  </RadioGroup>
  <button type="button">Outside</button>
{:else if scenario === 'arrow-nav-direction'}
  <DirectionProvider {direction}>
    <button type="button" data-testid="before">Before</button>
    <RadioGroup>
      <Radio.Root value="a" data-testid="a" />
      <Radio.Root value="b" data-testid="b" />
      <Radio.Root value="c" data-testid="c" />
    </RadioGroup>
    <button type="button" data-testid="after">After</button>
  </DirectionProvider>
{:else if scenario === 'arrow-nav-shift-direction'}
  <DirectionProvider {direction}>
    <RadioGroup>
      <Radio.Root value="a" data-testid="a" />
      <Radio.Root value="b" data-testid="b" />
      <Radio.Root value="c" data-testid="c" />
    </RadioGroup>
  </DirectionProvider>
{:else if scenario === 'item-removal-tabstop'}
  <RadioGroup bind:value={() => 'b', () => {}}>
    <Radio.Root value="a" data-testid="a" />
    <Radio.Root value="b" data-testid="b" />
    {#if showLast}
      <Radio.Root value="c" data-testid="c" />
    {/if}
  </RadioGroup>
{:else if scenario === 'style-hooks-toggle'}
  <RadioGroup>
    <Radio.Root value="a" data-testid="a">
      <Radio.Indicator keepMounted data-testid="indicator-a" />
    </Radio.Root>
    <Radio.Root value="b" data-testid="b">
      <Radio.Indicator keepMounted data-testid="indicator-b" />
    </Radio.Root>
  </RadioGroup>
{:else if scenario === 'no-forward-value'}
  <RadioGroup value="test" data-testid="radio-group">
    <Radio.Root value="" />
  </RadioGroup>
{:else if scenario === 'initial-tabindex'}
  <RadioGroup defaultValue="b">
    <Radio.Root value="a" data-testid="radio-a" />
    <Radio.Root value="b" data-testid="radio-b" />
  </RadioGroup>
{:else if scenario === 'native-label-implicit'}
  <RadioGroup {onValueChange}>
    <label data-testid="label">
      <Radio.Root value="apple" />
      Apple
    </label>
    <label data-testid="label">
      <Radio.Root value="banana" />
      Banana
    </label>
  </RadioGroup>
{:else if scenario === 'native-label-explicit'}
  <RadioGroup {onValueChange}>
    <div>
      <label data-testid="label" for="RadioA">Apple</label>
      <Radio.Root value="apple" id="RadioA" />
    </div>
    <div>
      <label data-testid="label" for="RadioB">Banana</label>
      <Radio.Root value="banana" id="RadioB" />
    </div>
  </RadioGroup>
{:else if scenario === 'field-name'}
  <Field.Root name="test" data-testid="field">
    <RadioGroup name="group">
      <Field.Item>
        <Radio.Root value="a" data-testid="item" />
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-focused-groups'}
  <Field.Root data-testid="field">
    {#if firstMounted}
      <RadioGroup data-testid="first" disabled={firstDisabled}>
        <Radio.Root value="a" data-testid="first-radio" />
      </RadioGroup>
    {/if}
  </Field.Root>
{:else if scenario === 'field-focused-move-then-unmount'}
  <Field.Root data-testid="field">
    <RadioGroup>
      {#if firstMounted}
        <Radio.Root value="a" data-testid="first-radio" />
      {/if}
      <Radio.Root value="b" data-testid="second-radio" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-focused-radio-unmount'}
  <Field.Root data-testid="field">
    <RadioGroup>
      {#if firstMounted}
        <Radio.Root value="a" data-testid="first-radio" />
      {/if}
      <Radio.Root value="b" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-focused-disabled-radio'}
  <Field.Root data-testid="field">
    <RadioGroup>
      <Radio.Root value="a" disabled data-testid="disabled-radio" />
      <Radio.Root value="b" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-focused-disabled-while-focused'}
  <Field.Root data-testid="field">
    <RadioGroup>
      <Radio.Root value="a" disabled={firstDisabled} data-testid="first-radio" />
      <Radio.Root value="b" data-testid="second-radio" />
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-focused-field-item-disabled'}
  <Field.Root data-testid="field">
    <RadioGroup>
      <Field.Item disabled>
        <Radio.Root value="a" data-testid="disabled-radio" />
      </Field.Item>
      <Field.Item>
        <Radio.Root value="b" />
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-root-disabled'}
  <Field.Root disabled>
    <RadioGroup>
      <Field.Item>
        <Radio.Root value="a" data-testid="radio" />
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-root-name'}
  <Field.Root name="field-radio">
    <RadioGroup value="a">
      <Field.Item>
        <Radio.Root value="a" data-testid="radio" />
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-root-revalidate-external'}
  <Field.Root validationMode="onChange" {validate} name="choices">
    <RadioGroup
      value={externalVal}
      onValueChange={(nextValue) => (externalVal = nextValue as string)}
    >
      <Field.Item>
        <Radio.Root value="a" data-testid="radio" />
      </Field.Item>
      <Field.Item>
        <Radio.Root value="b" data-testid="radio" />
      </Field.Item>
    </RadioGroup>
  </Field.Root>
  <button type="button" onclick={() => (externalVal = 'b')}>Select externally</button>
{:else if scenario === 'field-label-implicit'}
  <Field.Root name="options">
    <RadioGroup {onValueChange}>
      <Field.Item>
        <Field.Label data-testid="label">
          <Radio.Root value="apple" />
          Apple
        </Field.Label>
      </Field.Item>
      <Field.Item>
        <Field.Label data-testid="label">
          <Radio.Root value="banana" />
          Banana
        </Field.Label>
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-label-explicit'}
  <Field.Root name="options">
    <RadioGroup {onValueChange}>
      <Field.Item>
        <Radio.Root value="apple" />
        <Field.Label data-testid="label">Apple</Field.Label>
        <Field.Description data-testid="description">
          An apple is the round, edible fruit of an apple tree
        </Field.Description>
      </Field.Item>
      <Field.Item>
        <Radio.Root value="banana" />
        <Field.Label data-testid="label">Banana</Field.Label>
        <Field.Description data-testid="description">
          A banana is an elongated, edible fruit
        </Field.Description>
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-description'}
  <Field.Root name="apple">
    <RadioGroup defaultValue={[]} aria-describedby="external-description">
      <Field.Description data-testid="group-description">Group description</Field.Description>
      <Field.Item>
        <Field.Label>
          <Radio.Root value="fuji-apple" aria-describedby="radio-description" />
          Fuji
        </Field.Label>
      </Field.Item>
    </RadioGroup>
  </Field.Root>
{:else if scenario === 'field-validation-on-submit'}
  <Form>
    <Field.Root
      validate={(val) => {
        if (val === 'a') {
          return 'custom error a';
        }
        if (val === 'c') {
          return 'custom error c';
        }
        return null;
      }}
    >
      <RadioGroup>
        <Radio.Root value="a" data-testid="item" />
        <Radio.Root value="b" data-testid="item" />
        <Radio.Root value="c" data-testid="item" />
      </RadioGroup>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'field-validation-on-blur'}
  <Field.Root validationMode="onBlur" {validate}>
    <RadioGroup defaultValue="a">
      <Radio.Root value="a" data-testid="radio-a" />
      <Radio.Root value="b" data-testid="radio-b" />
    </RadioGroup>
  </Field.Root>
  <button type="button">Outside</button>
{:else if scenario === 'fieldset-input-ref-enable'}
  <fieldset disabled={fieldsetDisabled}>
    <RadioGroup bind:inputRef={capturedInputRef}>
      <Radio.Root value="a" data-testid="radio-a" />
    </RadioGroup>
  </fieldset>
  <button type="button" onclick={() => (fieldsetDisabled = false)}>Enable</button>
{:else if scenario === 'fieldset-legend-label'}
  <Field.Root name="test">
    <Fieldset.Root render={fieldsetAsRadioGroup} />
  </Field.Root>
{:else if scenario === 'fieldset-label-precedence'}
  <span id="explicit-label">Explicit label</span>
  <Field.Root name="choice">
    {#if showFieldLabel}
      {#key fieldLabelId}
        <Field.Label id={fieldLabelId} render={spanFieldLabel} nativeLabel={false} />
      {/key}
    {/if}
    <Fieldset.Root>
      {#if showLegend}
        {#key legendId}
          <Fieldset.Legend id={legendId}>Legend</Fieldset.Legend>
        {/key}
      {/if}
      <RadioGroup {...explicitLabel ? { 'aria-labelledby': 'explicit-label' } : {}}>
        <Radio.Root value="a" />
      </RadioGroup>
    </Fieldset.Root>
  </Field.Root>
  <button type="button" onclick={() => (explicitLabel = false)}>remove explicit</button>
  <button
    type="button"
    onclick={() => {
      fieldLabelId = 'field-label-b';
      showFieldLabel = true;
    }}
  >
    mount field replacement
  </button>
  <button type="button" onclick={() => (showFieldLabel = false)}>remove field label</button>
  <button
    type="button"
    onclick={() => {
      legendId = 'legend-b';
      showLegend = true;
    }}
  >
    mount legend replacement
  </button>
  <button type="button" onclick={() => (showLegend = false)}>remove legend</button>
{:else if scenario === 'browser-form-external'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <RadioGroup name="group" form="external-form" defaultValue="b">
    <Radio.Root value="a" />
    <Radio.Root value="b" />
  </RadioGroup>
{:else if scenario === 'form-native-validation'}
  <Form>
    <Field.Root name="test" data-testid="field">
      <RadioGroup name="group" required>
        <Field.Item>
          <Radio.Root value="a" data-testid="item" />
        </Field.Item>
      </RadioGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-submit-null'}
  <Form {onFormSubmit}>
    <Field.Root name="test">
      <RadioGroup name="group">
        <Radio.Root value="a" data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-unmount-all-required'}
  <Form {onFormSubmit}>
    <Field.Root name="choice">
      <RadioGroup required>
        {#if mountedRadio}
          <Radio.Root value="a" />
        {/if}
      </RadioGroup>
    </Field.Root>
    <button type="button" onclick={() => (mountedRadio = false)}>Remove</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-unmount-all-custom-validate'}
  <Form {onFormSubmit}>
    <Field.Root name="choice" {validate}>
      <RadioGroup>
        {#if mountedRadio}
          <Radio.Root value="a" />
        {/if}
      </RadioGroup>
      <Field.Error data-testid="error" />
    </Field.Root>
    <button type="button" onclick={() => (mountedRadio = false)}>Remove</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-exclude-disabled-selected'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="test">
      <RadioGroup name="group" defaultValue="a">
        <Radio.Root value="a" disabled={radioADisabled} data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="button" onclick={() => (radioADisabled = true)}>Disable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-reenable-selected'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="test">
      <RadioGroup name="group" defaultValue="a">
        <Radio.Root value="a" disabled={radioADisabled} data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="button" onclick={() => (radioADisabled = !radioADisabled)}>
      Toggle disabled
    </button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-exclude-initially-disabled'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="test">
      <RadioGroup name="group" defaultValue="a">
        <Radio.Root value="a" disabled data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-project-enabled'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="choice">
      <RadioGroup defaultValue="a">
        <Radio.Root value="a" data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-exclude-fieldset-disabled'}
  <Form {onFormSubmit} data-testid="form">
    <fieldset disabled>
      <Field.Root name="choice">
        <RadioGroup defaultValue="a">
          <Radio.Root value="a" data-testid="item-a" />
          <Radio.Root value="b" data-testid="item-b" />
        </RadioGroup>
      </Field.Root>
    </fieldset>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-enable-fieldset'}
  <Form {onFormSubmit} data-testid="form">
    <fieldset disabled={fieldsetDisabled}>
      <Field.Root name="choice">
        <RadioGroup defaultValue="a">
          <Radio.Root value="a" />
          <Radio.Root value="b" />
        </RadioGroup>
      </Field.Root>
    </fieldset>
    <button type="button" onclick={() => (fieldsetDisabled = false)}>Enable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-external-form-prop'}
  <form id="external-form"></form>
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="choice">
      <RadioGroup form="external-form" defaultValue="a">
        <Radio.Root value="a" data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-portaled-radio'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="choice">
      <RadioGroup defaultValue="a">
        <div {@attach portalTo(portalTarget)}>
          <Radio.Root value="a" />
        </div>
      </RadioGroup>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-portaled-group'}
  <Form {onFormSubmit}>
    <div {@attach portalTo(portalTarget)}>
      <Field.Root name="choice">
        <RadioGroup defaultValue="a">
          <Radio.Root value="a" />
          <Radio.Root value="b" />
        </RadioGroup>
      </Field.Root>
    </div>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-disabled-selected-required'}
  <Form {onFormSubmit} data-testid="form">
    <Field.Root name="choice">
      <RadioGroup required defaultValue="a">
        <Radio.Root value="a" disabled data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-clear-required-on-select'}
  <Form>
    <Field.Root name="test" data-testid="field">
      <RadioGroup name="group" required data-testid="group">
        <Radio.Root value="a" data-testid="item-a" />
        <Radio.Root value="b" data-testid="item-b" />
      </RadioGroup>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-focus-first-enabled'}
  <Form>
    <Field.Root name="test">
      <RadioGroup name="group" required>
        <Radio.Root value="a" disabled={allDisabled} data-testid="item-a" />
        <Radio.Root value="b" disabled={allDisabled} data-testid="item-b" />
      </RadioGroup>
    </Field.Root>
    <button type="button" onclick={() => (allDisabled = false)}>Enable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'browser-form-focus-after-fieldset-enabled'}
  <Form>
    <fieldset disabled={fieldsetDisabled}>
      <Field.Root name="test">
        <RadioGroup required>
          <Radio.Root value="a" data-testid="item-a" />
          <Radio.Root value="b" />
        </RadioGroup>
        <Field.Error match="valueMissing">required</Field.Error>
      </Field.Root>
    </fieldset>
    <button type="button" onclick={() => (fieldsetDisabled = false)}>Enable</button>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-clear-external-errors'}
  <Form errors={{ test: 'test' }}>
    <Field.Root name="test" data-testid="field">
      <RadioGroup data-testid="radio-group">
        <Field.Item>
          <Radio.Root value="a" data-testid="item-a" />
        </Field.Item>
        <Field.Item>
          <Radio.Root value="b" data-testid="item-b" />
        </Field.Item>
      </RadioGroup>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'form-error-aria-describedby'}
  <Form>
    <Field.Root name="test" data-testid="field">
      <RadioGroup name="group" required>
        <Field.Item>
          <Radio.Root value="a" />
          <Field.Description>description</Field.Description>
        </Field.Item>
      </RadioGroup>
      <Field.Error match="valueMissing" data-testid="error" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{/if}
