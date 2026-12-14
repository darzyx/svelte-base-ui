<script lang="ts">
  import { Switch, type SwitchRootProps } from '../../index.js';
  import { Field } from '../../../field/index.js';
  import { Form } from '../../../form/index.js';

  export type SwitchScenario =
    | 'imperative-attach'
    | 'controlled-toggle'
    | 'sibling-label'
    | 'dynamic-id-labels'
    | 'prefer-aria-label'
    | 'field-cancel'
    | 'parent-click'
    | 'readonly-wrapping-label'
    | 'input-ref'
    | 'style-hooks'
    | 'wrapping-label'
    | 'explicit-label'
    | 'native-button-label'
    | 'form-validation-lifecycle'
    | 'form-submit-field'
    | 'form-external'
    | 'form-external-unchecked'
    | 'form-disabled-unchecked'
    | 'form-native-comparison'
    | 'form-unchecked-value'
    | 'form-custom-unchecked-value'
    | 'form-value-and-unchecked'
    | 'form-native-validation'
    | 'form-external-errors'
    | 'field-disabled'
    | 'field-name'
    | 'field-basic'
    | 'field-default-checked'
    | 'field-remount-unchecked'
    | 'field-disabled-switch'
    | 'field-focused-without-blur'
    | 'field-validation-on-submit'
    | 'field-validation-on-change'
    | 'field-validate-once'
    | 'field-revalidate-external'
    | 'field-validation-on-blur'
    | 'field-label-implicit'
    | 'field-label-explicit'
    | 'field-label-non-native-button'
    | 'field-label-non-native-label'
    | 'field-description'
    | 'native-button';

  export interface SwitchRootUpstreamHostProps {
    scenario: SwitchScenario;
    nativeButton?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    defaultChecked?: boolean;
    firstMounted?: boolean;
    firstDisabled?: boolean;
    cancelChanges?: () => boolean;
    onCheckedChange?: SwitchRootProps['onCheckedChange'];
    onclick?: SwitchRootProps['onclick'];
    onParentClick?: () => void;
    onSubmit?: (event: SubmitEvent) => void;
    onNativeSubmit?: (event: SubmitEvent) => void;
    onInputRef?: (el: HTMLInputElement | null) => void;
    validate?: (value: unknown, formValues: Record<string, unknown>) => string | string[] | null | Promise<string | string[] | null>;
  }

  let {
    scenario,
    nativeButton = false,
    disabled = false,
    readOnly = false,
    required = false,
    defaultChecked = false,
    firstMounted = true,
    firstDisabled = false,
    cancelChanges,
    onCheckedChange: _onCheckedChange,
    onclick,
    onParentClick,
    onSubmit,
    onNativeSubmit,
    onInputRef,
    validate,
  }: SwitchRootUpstreamHostProps = $props();

  let controlledChecked = $state(false);
  let dynamicId = $state('switch-input-a');
  let remountUnchecked = $state(false);
  let externalChecked = $state(false);
  let capturedInputRef = $state<HTMLInputElement | null | undefined>(null);

  $effect(() => {
    onInputRef?.(capturedInputRef ?? null);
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

{#snippet spanOnlyRender(props: Record<string, any>)}
  <span {...props}></span>
{/snippet}

{#snippet nonNativeLabelRender(props: Record<string, any>)}
  <span {...props}>
    <Switch.Root data-testid="button" />
  </span>
{/snippet}

{#snippet imperativeRender(props: Record<string, any>)}
  <span {...props} {@attach imperativeAttach}></span>
{/snippet}

{#if scenario === 'imperative-attach'}
  <Switch.Root render={imperativeRender} />
{:else if scenario === 'controlled-toggle'}
  <div>
    <button type="button" onclick={() => (controlledChecked = !controlledChecked)}>Toggle</button>
    <Switch.Root checked={controlledChecked} />
  </div>
{:else if scenario === 'sibling-label'}
  <div>
    <label for="switch-input">Label</label>
    <Switch.Root id="switch-input" />
  </div>
{:else if scenario === 'dynamic-id-labels'}
  <label for="switch-input-a">Label A</label>
  <label for="switch-input-b">Label B</label>
  <Switch.Root id={dynamicId} />
  <button type="button" onclick={() => (dynamicId = 'switch-input-b')}>Toggle</button>
{:else if scenario === 'prefer-aria-label'}
  <label>
    <Switch.Root aria-label="Wi-Fi" />
    Wi-Fi
  </label>
  <Field.Root>
    <Field.Label>
      <Switch.Root aria-label="Bluetooth" />
      Bluetooth
    </Field.Label>
  </Field.Root>
{:else if scenario === 'field-cancel'}
  <Field.Root>
    <Switch.Root
      data-testid="button"
      onCheckedChange={(_checked, eventDetails) => eventDetails.cancel()}
    />
  </Field.Root>
{:else if scenario === 'parent-click'}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onclick={onParentClick}>
    <Switch.Root
      {nativeButton}
      render={nativeButton ? buttonRender : undefined}
      {onclick}
    />
  </div>
{:else if scenario === 'readonly-wrapping-label'}
  <label data-testid="label">
    <Switch.Root readOnly />
  </label>
{:else if scenario === 'input-ref'}
  <Switch.Root bind:inputRef={capturedInputRef} />
{:else if scenario === 'style-hooks'}
  <Switch.Root {defaultChecked} {disabled} {readOnly} {required}>
    <Switch.Thumb data-testid="thumb" />
  </Switch.Root>
{:else if scenario === 'wrapping-label'}
  <label data-testid="label">
    <Switch.Root />
    Toggle
  </label>
{:else if scenario === 'explicit-label'}
  <div>
    <label data-testid="label" for="mySwitch">Toggle</label>
    <Switch.Root id="mySwitch" />
  </div>
{:else if scenario === 'native-button-label'}
  <div>
    <label data-testid="label" for="mySwitch">Toggle</label>
    <Switch.Root id="mySwitch" nativeButton render={buttonRender} />
  </div>
{:else if scenario === 'form-validation-lifecycle'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="notifications">
      <Switch.Root
        required
        aria-describedby="external-description"
        onCheckedChange={(_checked, details) => {
          if (cancelChanges?.()) {
            details.cancel();
          }
        }}
      />
      <Field.Description data-testid="description">Choose a setting</Field.Description>
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
    <button type="reset">Reset</button>
  </Form>
{:else if scenario === 'form-submit-field'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-switch">
      <Switch.Root />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-external'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Switch.Root name="test-switch" form="external-form" />
{:else if scenario === 'form-external-unchecked'}
  <form id="external-form" onsubmit={onSubmit}>
    <button type="submit">Submit</button>
  </form>
  <Switch.Root name="test-switch" form="external-form" uncheckedValue="off" />
{:else if scenario === 'form-disabled-unchecked'}
  <form onsubmit={onSubmit}>
    <Switch.Root name="test-switch" uncheckedValue="off" disabled />
    <button type="submit">Submit</button>
  </form>
{:else if scenario === 'form-native-comparison'}
  <form onsubmit={onNativeSubmit}>
    <input type="checkbox" name="native" />
    <button type="submit">Submit Native</button>
  </form>
  <Form onsubmit={onSubmit}>
    <Field.Root name="custom">
      <Switch.Root />
    </Field.Root>
    <button type="submit">Submit Custom</button>
  </Form>
{:else if scenario === 'form-unchecked-value'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-switch">
      <Switch.Root uncheckedValue="off" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-custom-unchecked-value'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-switch">
      <Switch.Root uncheckedValue="false" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-value-and-unchecked'}
  <Form onsubmit={onSubmit}>
    <Field.Root name="test-switch">
      <Switch.Root value="yes" uncheckedValue="no" />
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-native-validation'}
  <Form>
    <Field.Root name="test">
      <Switch.Root name="switch" required />
      <Field.Error match="valueMissing" data-testid="error">required</Field.Error>
    </Field.Root>
    <button type="submit">Submit</button>
  </Form>
{:else if scenario === 'form-external-errors'}
  <Form errors={{ test: 'test' }}>
    <Field.Root name="test" data-testid="field">
      <Switch.Root data-testid="switch" />
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'field-disabled'}
  <Field.Root disabled>
    <Switch.Root />
  </Field.Root>
{:else if scenario === 'field-name'}
  <Field.Root name="field-switch">
    <Switch.Root />
  </Field.Root>
{:else if scenario === 'field-basic'}
  <Field.Root>
    <Switch.Root data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-default-checked'}
  <Field.Root>
    <Switch.Root data-testid="button" defaultChecked />
  </Field.Root>
{:else if scenario === 'field-remount-unchecked'}
  <Field.Root data-testid="root">
    {#key String(remountUnchecked)}
      <Switch.Root checked={!remountUnchecked} onCheckedChange={() => {}} />
    {/key}
    <button type="button" onclick={() => (remountUnchecked = true)}>clear</button>
  </Field.Root>
{:else if scenario === 'field-disabled-switch'}
  <Field.Root>
    <Switch.Root disabled data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-focused-without-blur'}
  <Field.Root data-testid="root">
    {#if firstMounted}
      <Switch.Root data-testid="first" disabled={firstDisabled} />
    {/if}
  </Field.Root>
{:else if scenario === 'field-validation-on-submit'}
  <Form>
    <Field.Root>
      <Switch.Root required />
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
    <Switch.Root data-testid="button" />
  </Field.Root>
{:else if scenario === 'field-validate-once'}
  <Field.Root validationMode="onChange" {validate}>
    <Switch.Root />
  </Field.Root>
{:else if scenario === 'field-revalidate-external'}
  <Field.Root validationMode="onChange" {validate} name="newsletters">
    <Switch.Root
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
    <Switch.Root data-testid="button" />
    <Field.Error data-testid="error" />
  </Field.Root>
{:else if scenario === 'field-label-implicit'}
  <Field.Root>
    <Field.Label data-testid="label">
      <Switch.Root />
      OK
    </Field.Label>
  </Field.Root>
{:else if scenario === 'field-label-explicit'}
  <Field.Root>
    <Field.Label data-testid="label">Label</Field.Label>
    <Switch.Root />
  </Field.Root>
{:else if scenario === 'field-label-non-native-button'}
  <Field.Root>
    <Field.Label data-testid="label">OK</Field.Label>
    <Switch.Root render={spanOnlyRender} nativeButton={false} />
  </Field.Root>
{:else if scenario === 'field-label-non-native-label'}
  <Field.Root>
    <Field.Label data-testid="label" render={nonNativeLabelRender} nativeLabel={false} />
  </Field.Root>
{:else if scenario === 'field-description'}
  <Field.Root>
    <Switch.Root data-testid="button" aria-describedby="external-description" />
    <Field.Description data-testid="description" />
  </Field.Root>
{:else if scenario === 'native-button'}
  <Switch.Root render={buttonRender} nativeButton />
{/if}
