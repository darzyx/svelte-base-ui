<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { mergeProps } from '../../merge-props/index.js';
  import {
    DEFAULT_VALIDITY_STATE,
    isEligibleInput,
    setFieldRootContext,
    type FieldControlRegistration,
    type FieldRootState,
    type FieldValidation,
    type FieldValidityData,
    type RegisteredInput,
    type RegisteredInputs,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabelableProvider } from '../../internals/labelable-provider/index.js';
  import { useFieldsetRootContext } from '../../fieldset/root/FieldsetRootContext.svelte.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createTimeout } from '../../utils/timeout.svelte.js';
  import type { HTMLProps } from '../../types/index.js';
  import type { FieldRootProps } from '../types.js';

  const validityKeys = Object.keys(DEFAULT_VALIDITY_STATE) as Array<keyof ValidityState>;

  function makeState(customError: boolean): Record<keyof ValidityState, boolean> {
    return { ...DEFAULT_VALIDITY_STATE, valid: !customError, customError };
  }

  function getNativeErrors(element: HTMLInputElement | null): string[] {
    return element && element.validationMessage ? [element.validationMessage] : [];
  }

  let {
    validate: validateProp,
    validationDebounceTime = 0,
    validationMode: validationModeProp,
    name,
    disabled: disabledProp = false,
    invalid: invalidProp,
    dirty: dirtyProp,
    touched: touchedProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: FieldRootProps = $props();

  const uid = $props.id();
  const formContext = useFormContext();
  const fieldsetContext = useFieldsetRootContext(true);
  const labelableContext = createLabelableProvider({ defaultId: `${uid}-control` });
  const debounceTimeout = createTimeout();

  const validationMode = $derived(validationModeProp ?? formContext.validationMode);
  const disabled = $derived(Boolean(fieldsetContext?.disabled) || disabledProp);

  let touchedInternal = $state(false);
  let dirtyInternal = $state(false);
  let filled = $state(false);
  let focused = $state(false);

  const touched = $derived(touchedProp ?? touchedInternal);
  const dirty = $derived(dirtyProp ?? dirtyInternal);

  let markedDirty = untrack(() => Boolean(dirtyProp));
  $effect.pre(() => {
    if (dirtyProp !== undefined) {
      markedDirty = dirtyProp;
    }
  });

  let registeredFieldName = $state<string | undefined>(undefined);
  const effectiveName = $derived(name ?? registeredFieldName);

  const focusOwnerRef: { current: unknown } = { current: undefined };
  const inputRef: { current: HTMLInputElement | null } = { current: null };
  const registeredInputs: RegisteredInputs = new Map();
  let validationCommitId = 0;
  let customValidityRecord: [element: HTMLInputElement, message: string, displaced: string] | null =
    null;

  let activeControlSource: symbol | null = null;
  let activeRegistration: FieldControlRegistration | null = null;
  const replacedControlRefs = new WeakSet<{ current: HTMLElement | null }>();
  let initialValueCaptured = false;
  let registeredFormId: string | undefined = undefined;
  let unregisterFormField: (() => void) | undefined = undefined;

  let validityData = $state<FieldValidityData>({
    state: { ...DEFAULT_VALIDITY_STATE },
    error: '',
    errors: [],
    value: null,
    initialValue: null,
  });

  const formError = $derived.by(() => {
    if (
      !effectiveName ||
      !Object.prototype.hasOwnProperty.call(formContext.errors, effectiveName)
    ) {
      return null;
    }
    return formContext.errors[effectiveName] ?? null;
  });

  const hasFormError = $derived(Boolean(Array.isArray(formError) ? formError.length : formError));
  const invalid = $derived(invalidProp === true || hasFormError);

  const valid = $derived<boolean | null>(
    invalid ? false : disabled ? null : validityData.state.valid,
  );

  const componentState = $derived<FieldRootState>({
    disabled,
    touched,
    dirty,
    valid,
    filled,
    focused,
  });

  function findRepresentativeInput(): HTMLInputElement | null {
    const formElement = formContext.elementRef.current;
    let fallback: HTMLInputElement | null = null;
    for (const [input, reg] of registeredInputs) {
      if (replacedControlRefs.has(reg.controlRef) || !isEligibleInput(input, formElement)) {
        continue;
      }
      if (!input.validity.valid) {
        return input;
      }
      fallback ??= input;
    }
    return fallback;
  }

  function resolveRepresentativeInput(): HTMLInputElement | null {
    return registeredInputs.size > 0 ? findRepresentativeInput() : inputRef.current;
  }

  function getInputControl(): HTMLElement | null {
    const element = findRepresentativeInput();
    return (element && registeredInputs.get(element)?.controlRef.current) || null;
  }

  function registerInput(element: HTMLInputElement, registration: RegisteredInput): () => void {
    registeredInputs.set(element, registration);
    return () => {
      registeredInputs.delete(element);
    };
  }

  function shouldValidateOnChange(): boolean {
    return (
      validationMode === 'onChange' ||
      (validationMode === 'onSubmit' && formContext.submitCount > 0)
    );
  }

  function setCustomValidity(element: HTMLInputElement, message: string): void {
    // Never reinstall a native constraint message as custom validity.
    const displaced = element.validity.customError ? element.validationMessage : '';
    const ownedMessage = message.replace(/\r\n?/g, '\n');
    element.setCustomValidity(ownedMessage);
    customValidityRecord = [element, ownedMessage, displaced];
  }

  function clearCustomValidity(): void {
    const record = customValidityRecord;
    customValidityRecord = null;
    // Replacement transfers ownership; barred controls hide `validationMessage`.
    if (record && (!record[0].willValidate || record[0].validationMessage === record[1])) {
      record[0].setCustomValidity(record[2]);
    }
  }

  function getNativeState(el: HTMLInputElement): Record<keyof ValidityState, boolean> {
    const computedState = validityKeys.reduce(
      (acc, key) => {
        acc[key] = el.validity[key];
        return acc;
      },
      {} as Record<keyof ValidityState, boolean>,
    );

    let hasOnlyValueMissingError = false;

    for (const key of validityKeys) {
      if (key === 'valid') {
        continue;
      }
      if (key === 'valueMissing' && computedState[key]) {
        hasOnlyValueMissingError = true;
      } else if (computedState[key]) {
        return computedState;
      }
    }

    // Only make `valueMissing` mark the field invalid if it's been changed to reduce error noise.
    if (hasOnlyValueMissingError && !markedDirty) {
      computedState.valid = true;
      computedState.valueMissing = false;
    }
    return computedState;
  }

  async function commit(value: unknown, revalidate = false): Promise<void> {
    validationCommitId += 1;
    const commitId = validationCommitId;

    function publish(validityState: FieldValidityData['state'], errorMessages: string[]): void {
      // `valueMissing` may be suppressed while the native message remains non-empty.
      const errors = validityState.valid === false ? errorMessages : [];
      validityData = {
        value,
        state: validityState,
        error: errors[0] ?? '',
        errors,
        initialValue: validityData.initialValue,
      };
    }

    let element = resolveRepresentativeInput();

    function refreshState(): FieldValidityData['state'] {
      element = resolveRepresentativeInput();
      // Barred controls expose no usable native constraint state.
      return element?.willValidate ? getNativeState(element) : makeState(false);
    }

    if (revalidate) {
      if (valid !== false || !element) {
        return;
      }

      if (!element.validity.valueMissing) {
        // The 'valueMissing' (required) condition has been resolved by the user typing.
        // Temporarily mark the field as valid for this onChange event.
        // Other native errors (e.g., typeMismatch) will be caught by full validation on blur or submit.
        clearCustomValidity();
        // Clearing can make another registered input with a custom error representative.
        const currentElement = resolveRepresentativeInput();
        const foreign = currentElement?.validity.customError ? getNativeErrors(currentElement) : [];
        publish(makeState(foreign.length > 0), foreign);
        return;
      }

      // A stale custom error can coexist with valueMissing, but defer any other native errors.
      for (const key of validityKeys) {
        if (
          key !== 'valid' &&
          key !== 'valueMissing' &&
          key !== 'customError' &&
          element.validity[key]
        ) {
          return;
        }
      }

      // Value is still missing: publish the current native state so valueMissing and the changed
      // value are observable immediately. Full custom validation still waits for its boundary.
    }

    debounceTimeout.clear();

    // Do not read Base UI's previous message back as a native constraint.
    clearCustomValidity();

    let nextState: FieldValidityData['state'] = refreshState();
    let validationErrors = element?.willValidate ? getNativeErrors(element) : [];

    const isValidatingOnChange = shouldValidateOnChange();

    // Native or externally set errors take precedence outside onChange validation.
    if (validationErrors.length === 0 || isValidatingOnChange) {
      const rawFormValues = formContext.getFormValues();
      const formValues =
        effectiveName && !(effectiveName in rawFormValues)
          ? { ...rawFormValues, [effectiveName]: value }
          : rawFormValues;
      const resultOrPromise = validateProp ? validateProp(value, formValues) : null;
      let result: string | string[] | null | void;

      if (
        typeof resultOrPromise === 'object' &&
        resultOrPromise !== null &&
        'then' in resultOrPromise
      ) {
        // Validity is unknown while the validator runs, so go neutral, but keep what must block
        // submission synchronously: native failures, and a previous custom error outside onSubmit
        // mode. A previous native error is never kept, since `nextState` already carries the fresh
        // native verdict.
        if (nextState.valid === false) {
          publish(nextState, validationErrors);
        } else if (validationMode === 'onSubmit' || !validityData.state.customError) {
          nextState.valid = null;
          publish(nextState, validationErrors);
        }

        // A rejected validator keeps the previously published state, so a transient
        // failure can't retire an error and unblock submission.
        result = await resultOrPromise;

        if (commitId !== validationCommitId) {
          return;
        }
        nextState = refreshState();
      } else {
        result = resultOrPromise;
      }

      // Empty results and empty array entries are valid.
      validationErrors = result ? ([] as string[]).concat(result).filter(Boolean) : [];

      if (validationErrors.length > 0) {
        nextState.valid = false;
        nextState.customError = true;
        // Keep custom errors for barred controls in field state only.
        if (element?.willValidate) {
          setCustomValidity(element, validationErrors.join('\n'));
        }
      } else {
        validationErrors = element?.willValidate ? getNativeErrors(element) : [];
      }
    }

    publish(nextState, validationErrors);
  }

  function change(value: unknown, cancelPending = false): void {
    debounceTimeout.clear();
    validationCommitId += 1;
    if (cancelPending) {
      return;
    }

    const validateOnChange = shouldValidateOnChange();
    if (validateOnChange && value !== '' && validationDebounceTime) {
      debounceTimeout.start(validationDebounceTime, () => {
        void commit(value);
      });
    } else {
      void commit(value, !validateOnChange);
    }
  }

  function getValueForForm(): unknown {
    if (!activeRegistration) {
      return undefined;
    }
    if (activeRegistration.getValue) {
      return activeRegistration.getValue();
    }
    return activeRegistration.value;
  }

  function getRegistrationValue(registration: FieldControlRegistration): unknown {
    return registration.value === undefined ? getValueForForm() : registration.value;
  }

  function captureInitialValue(registration: FieldControlRegistration): void {
    if (initialValueCaptured) {
      return;
    }
    initialValueCaptured = true;
    const initialValue = getRegistrationValue(registration);
    if (validityData.initialValue !== initialValue) {
      validityData = { ...validityData, initialValue };
    }
  }

  /**
   * Imperatively validates this field (accessible via `bind:this`).
   */
  export function validate(): void {
    markedDirty = true;
    if (!activeRegistration) {
      void commit(validityData.value);
      return;
    }
    void commit(getRegistrationValue(activeRegistration));
  }

  function syncFormRegistration(): void {
    const id = activeRegistration?.id;
    if (!id) {
      if (unregisterFormField) {
        unregisterFormField();
        unregisterFormField = undefined;
        registeredFormId = undefined;
      }
      return;
    }

    // Preserve Map insertion order in Form when updating an existing field registration.
    if (registeredFormId === id && unregisterFormField) {
      return;
    }

    if (unregisterFormField) {
      unregisterFormField();
      unregisterFormField = undefined;
    }

    registeredFormId = id;
    unregisterFormField = formContext.registerField(id, {
      get name() {
        return name ?? activeRegistration?.name;
      },
      validate,
      getValue: getValueForForm,
      getControlEl: () =>
        activeRegistration?.controlRef.current ?? getInputControl() ?? inputRef.current,
      getValidityData: () => ({
        state: {
          valid: !invalid && validityData.state.valid,
        },
        errors: hasFormError
          ? Array.isArray(formError)
            ? formError
            : formError
              ? [formError]
              : []
          : validityData.errors,
      }),
    });
  }

  $effect(() => {
    const rootName = name;
    if (activeRegistration) {
      registeredFieldName = rootName ? undefined : activeRegistration.name;
    }
  });

  $effect.pre(() => {
    return () => {
      if (unregisterFormField) {
        unregisterFormField();
        unregisterFormField = undefined;
        registeredFormId = undefined;
      }
    };
  });

  function getValidationProps(controlDisabled: boolean, externalProps: HTMLProps = {}): HTMLProps {
    const withDesc = labelableContext.getDescriptionProps(externalProps);
    return valid === false && !disabled && !controlDisabled
      ? mergeProps(withDesc, { 'aria-invalid': true })
      : withDesc;
  }

  const validation: FieldValidation = {
    commit,
    change,
    getInputValidationProps(externalProps: HTMLProps = {}) {
      return getValidationProps(false, externalProps);
    },
    getValidationProps,
    inputRef,
    registeredInputs,
    registerInput,
    getInputControl,
  };

  function registerFieldControl(
    source: symbol,
    registration: FieldControlRegistration | undefined,
  ): void {
    untrack(() => {
      if (registration === undefined) {
        if (activeControlSource === source) {
          activeControlSource = null;
          change(undefined, true);
          activeRegistration = null;
          registeredFieldName = undefined;
          syncFormRegistration();
        }
        return;
      }

      const previousSource = activeControlSource;
      // Drop work owned by a replaced control, but not on first registration.
      if (previousSource && previousSource !== source) {
        change(undefined, true);
        const previousControlRef = activeRegistration?.controlRef;
        if (previousControlRef && previousControlRef !== registration.controlRef) {
          replacedControlRefs.add(previousControlRef);
        }
      }

      activeControlSource = source;
      activeRegistration = registration;
      registeredFieldName = name ? undefined : registration.name;
      captureInitialValue(registration);
      syncFormRegistration();
    });
  }

  setFieldRootContext({
    get invalid() {
      return invalid;
    },
    get name() {
      return effectiveName;
    },
    get disabled() {
      return disabled;
    },
    get touched() {
      return touched;
    },
    get dirty() {
      return dirty;
    },
    get filled() {
      return filled;
    },
    get focused() {
      return focused;
    },
    get valid() {
      return valid;
    },
    get state() {
      return componentState;
    },
    get validityData() {
      return validityData;
    },
    get validationMode() {
      return validationMode;
    },
    shouldValidateOnChange,
    validation,
    focusOwnerRef,
    setTouched(v) {
      if (touchedProp === undefined) {
        untrack(() => {
          touchedInternal = v;
        });
      }
    },
    setDirty(v) {
      if (dirtyProp !== undefined) {
        return;
      }
      if (v) {
        markedDirty = true;
      }
      untrack(() => {
        dirtyInternal = v;
      });
    },
    setFilled(v) {
      untrack(() => {
        filled = v;
      });
    },
    setFocused(v) {
      untrack(() => {
        focused = v;
      });
    },
    registerFieldControl,
  });
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={[restProps]}
>
  {@render children?.()}
</Render>
