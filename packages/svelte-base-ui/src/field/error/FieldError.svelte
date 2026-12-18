<script lang="ts">
  import { Render } from '../../use-render/index.js';
  import {
    useFieldRootContext,
    type FieldValidityData,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { resolveRenderedId } from '../../internals/resolveRenderedId.svelte.js';
  import { createTransitionStatus } from '../../internals/createTransitionStatus.svelte.js';
  import { createOpenChangeComplete } from '../../internals/createOpenChangeComplete.svelte.js';
  import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import type { FieldErrorProps, FieldErrorState } from '../types.js';

  const stateAttributesMapping: StateAttributesMapping<FieldErrorState> = {
    ...fieldValidityMapping,
    ...transitionStatusMapping,
  };

  let {
    id: idProp,
    match,
    forceShow = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FieldErrorProps = $props();

  const generatedId = $props.id();
  const field = useFieldRootContext();
  const labelable = useLabelableContext();
  const form = useFormContext();

  const formError = $derived.by(() => {
    if (!field.name || !Object.prototype.hasOwnProperty.call(form.errors, field.name)) {
      return null;
    }
    return form.errors[field.name] ?? null;
  });
  const hasFormError = $derived(Boolean(Array.isArray(formError) ? formError.length : formError));
  const hasSpecificMatch = $derived(typeof match === 'string');

  const rendered = $derived.by(() => {
    if (forceShow || match === true) {
      return true;
    }
    if (field.disabled) {
      return false;
    }
    if (hasSpecificMatch) {
      return Boolean(field.validityData.state[match as keyof FieldValidityData['state']]);
    }
    return hasFormError || field.validityData.state.valid === false;
  });

  const transition = createTransitionStatus(() => rendered);
  const id = $derived(
    transition.mounted
      ? resolveRenderedId({ id: idProp ?? undefined, render }, generatedId) || undefined
      : undefined,
  );
  let errorEl = $state.raw<HTMLDivElement | null>(null);

  $effect.pre(() => {
    if (!rendered || !id) {
      return undefined;
    }
    labelable.setMessageIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    return () => {
      labelable.setMessageIds((prev) => prev.filter((item) => item !== id));
    };
  });

  const currentError = $derived.by<string | string[] | null | undefined>(() => {
    if (!hasSpecificMatch && hasFormError) {
      return formError;
    }
    if (field.validityData.errors.length > 1) {
      return field.validityData.errors;
    }
    return field.validityData.error;
  });

  let lastRenderedError = $state<string | string[] | null | undefined>(null);
  $effect.pre(() => {
    if (rendered) {
      lastRenderedError = currentError;
    }
  });

  const displayedError = $derived(rendered ? currentError : lastRenderedError);

  createOpenChangeComplete({
    open: () => rendered,
    getElement: () => errorEl,
    onComplete() {
      if (!rendered) {
        transition.setMounted(false);
      }
    },
  });

  const componentState = $derived<FieldErrorState>({
    ...field.state,
    transitionStatus: transition.transitionStatus,
  });

  const renderProps = $derived([{ id }, restProps]);
</script>

<Render
  defaultTagName="div"
  enabled={transition.mounted}
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    errorEl = node;
  }}
  props={renderProps}
>
  {#if children}
    {@render children()}
  {:else if Array.isArray(displayedError)}
    {#if displayedError.length > 1}
      <ul>
        {#each displayedError as message, i (i)}
          <li>{message}</li>
        {/each}
      </ul>
    {:else if displayedError.length === 1}
      {displayedError[0]}
    {/if}
  {:else if displayedError}
    {displayedError}
  {/if}
</Render>
