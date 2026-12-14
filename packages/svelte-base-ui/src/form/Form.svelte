<script lang="ts" generics="FormValues extends Record<string, any> = Record<string, any>">
  import { untrack } from 'svelte';
  import { Render } from '../use-render/index.js';
  import { createGenericEventDetails } from '../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../internals/reasons.js';
  import {
    setFormContext,
    type FormFieldRegistration,
  } from '../internals/form-context/index.js';
  import type { BaseUIEvent } from '../types/index.js';
  import type { FormProps, FormState } from './types.js';

  let {
    validationMode = 'onSubmit',
    errors: externalErrors,
    onFormSubmit,
    onsubmit,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLFormElement | null | undefined>(),
    children,
    ...restProps
  }: FormProps<FormValues> = $props();

  const fields = new Map<string, FormFieldRegistration>();
  const elementRef: { current: HTMLFormElement | null } = { current: null };
  let submitCount = $state(0);
  let submittedPendingFocus = false;
  let errors = $state<Record<string, string | string[]> | undefined>(
    untrack(() => externalErrors),
  );

  // Sync externalErrors when parent updates it
  let prevExternalErrors = untrack(() => externalErrors);
  $effect.pre(() => {
    if (externalErrors !== prevExternalErrors) {
      prevExternalErrors = externalErrors;
      errors = externalErrors;
    }
  });

  function comesBeforeInSameTree(element: Node, reference: Node): boolean {
    const position = element.compareDocumentPosition(reference);
    return (
      (position & Node.DOCUMENT_POSITION_DISCONNECTED) === 0 &&
      (position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    );
  }

  function focusFirstInvalid(): boolean {
    let hasInvalid = false;
    let firstControl: HTMLElement | null = null;
    for (const field of fields.values()) {
      if (field.getValidityData().state.valid !== false) {
        continue;
      }
      hasInvalid = true;
      const control = field.getControlEl();
      if (control && (!firstControl || comesBeforeInSameTree(control, firstControl))) {
        firstControl = control;
      }
    }
    if (firstControl) {
      firstControl.focus();
      if (firstControl.tagName === 'INPUT') {
        (firstControl as HTMLInputElement).select();
      }
      return true;
    }
    return hasInvalid;
  }

  $effect(() => {
    // Track errors changes after submission to focus server-returned invalid fields
    void errors;
    if (!submittedPendingFocus) return;
    submittedPendingFocus = false;
    focusFirstInvalid();
  });

  function getFormValues(): Record<string, any> {
    const values: Record<string, any> = {};
    for (const field of fields.values()) {
      if (field.name) {
        values[field.name] = field.getValue();
      }
    }
    return values;
  }

  function clearErrors(name: string | undefined): void {
    if (!name || !errors || !Object.prototype.hasOwnProperty.call(errors, name)) {
      return;
    }
    const next = { ...errors };
    delete next[name];
    errors = next;
  }

  function registerField(id: string, field: FormFieldRegistration): () => void {
    fields.set(id, field);
    return () => {
      if (fields.get(id) === field) {
        fields.delete(id);
      }
    };
  }

  /**
   * Validates all fields (or a single field by name). Accessible via `bind:this`.
   */
  export function validate(fieldName?: string): void {
    if (fieldName) {
      for (const field of fields.values()) {
        if (field.name === fieldName) {
          field.validate();
          return;
        }
      }
    } else {
      for (const field of fields.values()) {
        field.validate();
      }
    }
  }

  setFormContext({
    get errors() {
      return errors ?? {};
    },
    get submitCount() {
      return submitCount;
    },
    get validationMode() {
      return validationMode;
    },
    elementRef,
    clearErrors,
    registerField,
    getFormValues,
  });

  function handleSubmit(event: BaseUIEvent<SubmitEvent>): void {
    submitCount += 1;

    for (const field of fields.values()) {
      field.validate();
    }

    if (focusFirstInvalid()) {
      event.preventDefault();
      return;
    }

    submittedPendingFocus = true;
    onsubmit?.(event as any);

    if (onFormSubmit) {
      event.preventDefault();
      const formValues = getFormValues() as FormValues;
      onFormSubmit(formValues, createGenericEventDetails(REASONS.none, event));
    }
  }

  const componentState: FormState = {};
  const renderProps = $derived([
    {
      novalidate: true,
      onsubmit: handleSubmit,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="form"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    elementRef.current = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
