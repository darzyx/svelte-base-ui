<script lang="ts">
  import { untrack } from 'svelte';
  import { Field } from '../../field/index.js';
  import { Form } from '../../form/index.js';
  import { NumberField } from '../index.js';
  import type {
    NumberFieldRootChangeEventDetails,
    NumberFieldRootCommitEventDetails,
  } from '../types.js';
  import type { NumberFieldTestHostProps } from './testUtils.js';

  let {
    mounted = true,
    rootMounted = true,
    rootProps = {},
    valueMode = 'uncontrolled',
    initialValue = null,
    controlledValue = null,
    externalButtonValue,
    externalButtonLabel = 'external',
    externalButtonInsideRoot = true,
    withGroup = false,
    withInput = true,
    withIncrement = false,
    withDecrement = false,
    withScrubArea = false,
    scrubAreaMounted = true,
    withScrubAreaCursor = false,
    secondScrubArea = false,
    scrubAreaLabel,
    onScrubAreaLabelClick,
    inputProps = {},
    incrementProps = {},
    decrementProps = {},
    scrubAreaProps = {},
    scrubArea2Props = {},
    scrubAreaCursorProps = {},
    scrubAreaCursor2Props = {},
    stopAncestorPointerUp = false,
    withField = false,
    fieldProps = {},
    fieldLabel = false,
    fieldLabelTestId = 'label',
    fieldDescription = false,
    fieldDescriptionTestId = 'description',
    fieldErrors = [],
    withForm = false,
    formProps = {},
    formServerErrorOnSubmit,
    withNativeForm = false,
    onNativeFormSubmit,
    nativeFormTestId = 'form',
    externalFormId,
    withSubmitButton = false,
    submitLabel = 'Submit',
    submitTestId,
    renderCursorOutsideScrubArea = false,
  }: NumberFieldTestHostProps = $props();

  let selfValue = $state<number | null>(untrack(() => initialValue));
  let formErrors = $state<Record<string, string | string[]> | undefined>(
    untrack(() => formProps.errors),
  );

  function handleValueChange(
    nextValue: number | null,
    details: NumberFieldRootChangeEventDetails,
  ): void {
    rootProps.onValueChange?.(nextValue, details);
    if (valueMode === 'controlled-self' && !details.isCanceled) {
      selfValue = nextValue;
    }
  }

  function handleValueCommitted(
    nextValue: number | null,
    details: NumberFieldRootCommitEventDetails,
  ): void {
    rootProps.onValueCommitted?.(nextValue, details);
  }

  function handleFormSubmit(event: SubmitEvent): void {
    formProps.onsubmit?.(event as any);
    if (formServerErrorOnSubmit) {
      event.preventDefault();
      formErrors = formServerErrorOnSubmit;
    }
  }
</script>

{#snippet innerParts()}
  {#if withInput}
    <NumberField.Input {...inputProps} />
  {/if}
  {#if withIncrement}
    <NumberField.Increment {...incrementProps} />
  {/if}
  {#if withDecrement}
    <NumberField.Decrement {...decrementProps} />
  {/if}
  {#if renderCursorOutsideScrubArea}
    <NumberField.ScrubAreaCursor {...scrubAreaCursorProps} />
  {/if}
  {#if withScrubArea && scrubAreaMounted}
    <NumberField.ScrubArea {...scrubAreaProps}>
      {#if scrubAreaLabel}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <!-- svelte-ignore a11y_label_has_associated_control -->
        <label onclick={onScrubAreaLabelClick}>{scrubAreaLabel}</label>
      {/if}
      {#if withScrubAreaCursor}
        <NumberField.ScrubAreaCursor {...scrubAreaCursorProps} />
      {/if}
    </NumberField.ScrubArea>
  {/if}
  {#if secondScrubArea}
    <NumberField.ScrubArea {...scrubArea2Props}>
      {#if withScrubAreaCursor}
        <NumberField.ScrubAreaCursor {...scrubAreaCursor2Props} />
      {/if}
    </NumberField.ScrubArea>
  {/if}
  {#if externalButtonValue !== undefined && externalButtonInsideRoot}
    <button
      type="button"
      onclick={() => {
        selfValue = externalButtonValue;
      }}
    >
      {externalButtonLabel}
    </button>
  {/if}
{/snippet}

{#snippet numberFieldBlock()}
  {#if rootMounted}
    {#if valueMode === 'controlled-self'}
      <NumberField.Root
        {...rootProps}
        bind:value={() => selfValue, () => {}}
        onValueChange={handleValueChange}
        onValueCommitted={handleValueCommitted}
      >
        {#if withGroup}
          <NumberField.Group>
            {@render innerParts()}
          </NumberField.Group>
        {:else}
          {@render innerParts()}
        {/if}
      </NumberField.Root>
    {:else if valueMode === 'controlled-prop'}
      <NumberField.Root
        {...rootProps}
        bind:value={() => controlledValue, () => {}}
        onValueChange={handleValueChange}
        onValueCommitted={handleValueCommitted}
      >
        {#if withGroup}
          <NumberField.Group>
            {@render innerParts()}
          </NumberField.Group>
        {:else}
          {@render innerParts()}
        {/if}
      </NumberField.Root>
    {:else}
      <NumberField.Root
        {...rootProps}
        onValueChange={handleValueChange}
        onValueCommitted={handleValueCommitted}
      >
        {#if withGroup}
          <NumberField.Group>
            {@render innerParts()}
          </NumberField.Group>
        {:else}
          {@render innerParts()}
        {/if}
      </NumberField.Root>
    {/if}
  {/if}
{/snippet}

{#snippet fieldBlock()}
  {#if withField}
    <Field.Root {...fieldProps}>
      {@render numberFieldBlock()}
      {#if fieldLabel}
        <Field.Label data-testid={fieldLabelTestId} />
      {/if}
      {#if fieldDescription}
        <Field.Description data-testid={fieldDescriptionTestId} />
      {/if}
      {#each fieldErrors as err, idx (idx)}
        {#if err.text !== undefined}
          <Field.Error match={err.match} data-testid={err.testId ?? 'error'}>
            {err.text}
          </Field.Error>
        {:else}
          <Field.Error match={err.match} data-testid={err.testId ?? 'error'} />
        {/if}
      {/each}
    </Field.Root>
  {:else}
    {@render numberFieldBlock()}
  {/if}
{/snippet}

{#snippet bodyBlock()}
  {#if externalFormId}
    <form id={externalFormId} onsubmit={onNativeFormSubmit}>
      <button type="submit" data-testid={submitTestId}>{submitLabel}</button>
    </form>
    {@render fieldBlock()}
  {:else if withForm}
    <Form
      {...formProps}
      errors={formServerErrorOnSubmit ? formErrors : formProps.errors}
      onsubmit={handleFormSubmit}
    >
      {@render fieldBlock()}
      {#if withSubmitButton}
        <button type="submit" data-testid={submitTestId}>{submitLabel}</button>
      {/if}
      {#if externalButtonValue !== undefined && !externalButtonInsideRoot}
        <button
          type="button"
          onclick={() => {
            selfValue = externalButtonValue;
          }}
        >
          {externalButtonLabel}
        </button>
      {/if}
    </Form>
  {:else if withNativeForm}
    <form data-testid={nativeFormTestId} onsubmit={onNativeFormSubmit}>
      {@render fieldBlock()}
      {#if withSubmitButton}
        <button type="submit" data-testid={submitTestId}>{submitLabel}</button>
      {/if}
    </form>
  {:else}
    {@render fieldBlock()}
    {#if externalButtonValue !== undefined && !externalButtonInsideRoot}
      <button
        type="button"
        onclick={() => {
          selfValue = externalButtonValue;
        }}
      >
        {externalButtonLabel}
      </button>
    {/if}
  {/if}
{/snippet}

{#if mounted}
  {#if stopAncestorPointerUp}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div onpointerup={(event) => event.stopPropagation()}>
      {@render bodyBlock()}
    </div>
  {:else}
    {@render bodyBlock()}
  {/if}
{/if}
