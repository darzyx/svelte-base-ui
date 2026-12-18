<script lang="ts">
  import { PasswordFieldPreview as PasswordField } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';
  import { Input } from '../../input/index.js';
  import { CSPProvider } from '../../csp-provider/index.js';
  import type { PasswordFieldInputChangeEventDetails } from '../types.js';

  let {
    scenario = 'defaults',
    useBaseUiInput = false,
    validate,
    validateOther,
    onValueChange,
    onOtherValueChange,
    onTypeAtMount,
    step = 0,
    id = 'password',
    disableStyleElements = false,
    nonce,
    autofocus = false,
    required = false,
    fieldDisabled = false,
    fieldValidationMode,
  }: {
    scenario?:
      | 'field-conformance-label'
      | 'field-conformance-state'
      | 'field-conformance-autofocus'
      | 'field-conformance-validity'
      | 'field-conformance-on-value-change'
      | 'field-conformance-disabled'
      | 'visibility-state-callback'
      | 'defaults'
      | 'overrides'
      | 'untyped-type-prop'
      | 'ssr-default-revealed'
      | 'changing-attachment-same-input'
      | 'replace-input-while-revealed'
      | 'autocomplete-toggle'
      | 'mount-as-password'
      | 'root-disabled'
      | 'input-id-label'
      | 'input-id-over-root'
      | 'render-id'
      | 'controlled-value'
      | 'bind-value'
      | 'field-render-id'
      | 'field-validate-once-base-input'
      | 'field-controlled-base-input'
      | 'field-separate-control-in-render'
      | 'field-explicit-id-base-input'
      | 'field-error-next-to-base-input'
      | 'field-state-callback-base-input'
      | 'form-error-canceled-base-input'
      | 'csp-disable-style';
    useBaseUiInput?: boolean;
    validate?: (value: unknown) => string | null;
    validateOther?: (value: unknown) => string | null;
    onValueChange?: (value: string, details: PasswordFieldInputChangeEventDetails) => void;
    onOtherValueChange?: (value: string) => void;
    onTypeAtMount?: (type: string) => void;
    step?: number;
    id?: string;
    disableStyleElements?: boolean;
    nonce?: string;
    autofocus?: boolean;
    required?: boolean;
    fieldDisabled?: boolean;
    fieldValidationMode?: 'onSubmit' | 'onBlur' | 'onChange';
  } = $props();

  let controlledVal = $state('');
  let boundVal = $state('');
  let typeAtMountRecorded = false;
  const untypedEmailProps = { type: 'email' } as Record<string, any>;

  function mountTypeAttachment(node: HTMLInputElement) {
    if (!typeAtMountRecorded) {
      typeAtMountRecorded = true;
      onTypeAtMount?.(node.type);
    }
  }
</script>

{#snippet baseInputRender(props: Record<string, any>)}
  <Input {...props} />
{/snippet}

{#if scenario === 'field-conformance-label'}
  <Field.Root>
    <Field.Label>Label</Field.Label>
    <PasswordField.Root>
      {#if useBaseUiInput}
        <PasswordField.Input render={baseInputRender} />
      {:else}
        <PasswordField.Input />
      {/if}
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-conformance-state'}
  <Field.Root>
    <PasswordField.Root>
      {#if useBaseUiInput}
        <PasswordField.Input data-testid="control" render={baseInputRender} />
      {:else}
        <PasswordField.Input data-testid="control" />
      {/if}
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-conformance-autofocus'}
  <Field.Root>
    <PasswordField.Root>
      {#if useBaseUiInput}
        <!-- svelte-ignore a11y_autofocus -->
        <PasswordField.Input data-testid="control" {autofocus} render={baseInputRender} />
      {:else}
        <!-- svelte-ignore a11y_autofocus -->
        <PasswordField.Input data-testid="control" {autofocus} />
      {/if}
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-conformance-validity'}
  <Field.Root validationMode={fieldValidationMode ?? 'onChange'}>
    <PasswordField.Root>
      {#if useBaseUiInput}
        <PasswordField.Input data-testid="control" {required} render={baseInputRender} />
      {:else}
        <PasswordField.Input data-testid="control" {required} />
      {/if}
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-conformance-on-value-change'}
  <Field.Root>
    <PasswordField.Root>
      {#if useBaseUiInput}
        <PasswordField.Input {onValueChange} render={baseInputRender} />
      {:else}
        <PasswordField.Input {onValueChange} />
      {/if}
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-conformance-disabled'}
  <Field.Root disabled={fieldDisabled || true}>
    <PasswordField.Root>
      {#if useBaseUiInput}
        <PasswordField.Input data-testid="control" render={baseInputRender} />
      {:else}
        <PasswordField.Input data-testid="control" />
      {/if}
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'visibility-state-callback'}
  <PasswordField.Root>
    <PasswordField.Input class={(state) => (state.revealed ? 'revealed' : 'masked')} />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'defaults'}
  <PasswordField.Root>
    <PasswordField.Input />
  </PasswordField.Root>
{:else if scenario === 'overrides'}
  <PasswordField.Root>
    <PasswordField.Input
      autocomplete="new-password"
      autocapitalize="on"
      autocorrect="on"
      spellcheck={true}
    />
  </PasswordField.Root>
{:else if scenario === 'untyped-type-prop'}
  <PasswordField.Root defaultRevealed>
    <PasswordField.Input {...untypedEmailProps} />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'ssr-default-revealed'}
  <PasswordField.Root defaultRevealed>
    <PasswordField.Input />
  </PasswordField.Root>
{:else if scenario === 'changing-attachment-same-input'}
  <PasswordField.Root defaultRevealed>
    <PasswordField.Input
      value={controlledVal}
      onValueChange={(next) => {
        controlledVal = next;
      }}
    >
      {#snippet render(props)}
        <input
          {...props}
          {@attach (_node) => {
            void controlledVal;
          }}
        />
      {/snippet}
    </PasswordField.Input>
  </PasswordField.Root>
{:else if scenario === 'replace-input-while-revealed'}
  <PasswordField.Root>
    <PasswordField.Input>
      {#snippet render(props)}
        {#key step}
          <input {...props} />
        {/key}
      {/snippet}
    </PasswordField.Input>
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'autocomplete-toggle'}
  <PasswordField.Root>
    <PasswordField.Input autocomplete="new-password" />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'mount-as-password'}
  <PasswordField.Root defaultRevealed>
    <PasswordField.Input>
      {#snippet render(props)}
        <input {...props} {@attach mountTypeAttachment} />
      {/snippet}
    </PasswordField.Input>
  </PasswordField.Root>
{:else if scenario === 'root-disabled'}
  <PasswordField.Root disabled>
    <PasswordField.Input data-testid="input" />
  </PasswordField.Root>
{:else if scenario === 'input-id-label'}
  <PasswordField.Root>
    <label for="password">Password</label>
    <PasswordField.Input id="password" name="password" />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'input-id-over-root'}
  <PasswordField.Root id="root-id">
    <PasswordField.Input id="input-id" />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'render-id'}
  <PasswordField.Root id="root-id">
    <PasswordField.Input>
      {#snippet render(props)}
        <input {...props} id="actual" />
      {/snippet}
    </PasswordField.Input>
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'controlled-value'}
  <PasswordField.Root>
    <PasswordField.Input
      value={controlledVal}
      onValueChange={(nextValue, eventDetails) => {
        onValueChange?.(nextValue, eventDetails);
        controlledVal = nextValue.toUpperCase();
      }}
    />
  </PasswordField.Root>
{:else if scenario === 'bind-value'}
  <PasswordField.Root>
    <PasswordField.Input bind:value={boundVal} />
    <output data-testid="bound-output">{boundVal}</output>
  </PasswordField.Root>
{:else if scenario === 'field-render-id'}
  <Field.Root>
    <Field.Label>Password</Field.Label>
    <PasswordField.Root>
      <PasswordField.Input>
        {#snippet render(props)}
          <input {...props} id="actual" />
        {/snippet}
      </PasswordField.Input>
      <PasswordField.Toggle />
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-validate-once-base-input'}
  <Field.Root validationMode="onChange" {validate}>
    <Field.Label>Password</Field.Label>
    <PasswordField.Root>
      <PasswordField.Input>
        {#snippet render(props)}
          <Input {...props} data-testid="input" />
        {/snippet}
      </PasswordField.Input>
      <PasswordField.Toggle />
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-controlled-base-input'}
  <Field.Root validationMode="onChange" {validate}>
    <PasswordField.Root>
      <PasswordField.Input>
        {#snippet render(props)}
          <Input
            {...props}
            data-testid="input"
            value={controlledVal}
            onValueChange={(nextValue, details) => {
              onValueChange?.(nextValue, details);
              controlledVal = nextValue;
            }}
          />
        {/snippet}
      </PasswordField.Input>
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-separate-control-in-render'}
  <Field.Root validationMode="onChange" {validate}>
    <PasswordField.Root>
      <PasswordField.Input data-testid="password">
        {#snippet render(props)}
          <div>
            <input {...props} />
            <Field.Root name="other" validationMode="onChange" validate={validateOther}>
              <Field.Label>Other</Field.Label>
              <Input
                onValueChange={(nextValue) => {
                  onOtherValueChange?.(nextValue);
                }}
              />
            </Field.Root>
          </div>
        {/snippet}
      </PasswordField.Input>
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-explicit-id-base-input'}
  <Field.Root>
    <label for={id}>Password</label>
    <PasswordField.Root>
      <PasswordField.Input {id} render={baseInputRender} />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-error-next-to-base-input'}
  <Field.Root>
    <PasswordField.Root>
      <PasswordField.Input>
        {#snippet render(props)}
          <div>
            <Input {...props} />
            <Field.Error match data-testid="error">Required</Field.Error>
          </div>
        {/snippet}
      </PasswordField.Input>
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-state-callback-base-input'}
  <Field.Root invalid>
    <PasswordField.Root>
      <PasswordField.Input>
        {#snippet render(props)}
          <Input {...props} class={(state) => (state.valid === false ? 'invalid' : 'valid')} />
        {/snippet}
      </PasswordField.Input>
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'form-error-canceled-base-input'}
  <Form errors={{ password: 'Incorrect password' }}>
    <Field.Root name="password">
      <PasswordField.Root>
        <PasswordField.Input
          render={baseInputRender}
          onValueChange={(_value, eventDetails) => eventDetails.cancel()}
        />
      </PasswordField.Root>
      <Field.Error data-testid="error" />
    </Field.Root>
  </Form>
{:else if scenario === 'csp-disable-style'}
  <CSPProvider {disableStyleElements} {nonce}>
    <PasswordField.Root>
      <PasswordField.Input />
    </PasswordField.Root>
  </CSPProvider>
{/if}
