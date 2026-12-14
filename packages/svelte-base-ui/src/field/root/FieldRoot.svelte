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
  const fieldRegistrationId = `${uid}-field`;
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
  let markedDirty = false;

  const touched = $derived(touchedProp ?? touchedInternal);
  const dirty = $derived(dirtyProp ?? dirtyInternal);

  const focusOwnerRef: { current: unknown } = { current: undefined };
  const inputRef: { current: HTMLInputElement | null } = { current: null };
  const registeredInputs: RegisteredInputs = new Map();
  const controlRegistrations = new Map<symbol, FieldControlRegistration>();
  let validationCommitId = 0;

  let validityData = $state<FieldValidityData>({
    state: { ...DEFAULT_VALIDITY_STATE },
    error: '',
    errors: [],
    value: null,
    initialValue: null,
  });

  const formError = $derived.by(() => {
    if (!name || !Object.prototype.hasOwnProperty.call(formContext.errors, name)) {
      return null;
    }
    return formContext.errors[name] ?? null;
  });

  const hasFormError = $derived(Boolean(Array.isArray(formError) ? formError.length : formError));
  const invalid = $derived(invalidProp === true || hasFormError);

  const effectiveValidityData = $derived.by<FieldValidityData>(() => {
    if (!hasFormError) {
      return validityData;
    }
    const formErrorsList = Array.isArray(formError) ? formError : formError ? [formError] : [];
    return {
      ...validityData,
      state: {
        ...validityData.state,
        valid: false,
      },
      error: formErrorsList[0] ?? '',
      errors: formErrorsList,
    };
  });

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

  function getActiveControlRegistration(): FieldControlRegistration | undefined {
    let last: FieldControlRegistration | undefined;
    for (const reg of controlRegistrations.values()) {
      last = reg;
    }
    return last;
  }

  function findRepresentativeInput(): HTMLInputElement | null {
    const formElement = formContext.elementRef.current;
    let fallback: HTMLInputElement | null = null;
    for (const input of registeredInputs.keys()) {
      if (!isEligibleInput(input, formElement)) {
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

  function readNativeValidity(
    el: HTMLInputElement | null,
  ): FieldValidityData['state'] & { message: string } {
    if (el && el.willValidate && !el.disabled) {
      const v = el.validity;
      const computed = {
        badInput: v.badInput,
        customError: v.customError,
        patternMismatch: v.patternMismatch,
        rangeOverflow: v.rangeOverflow,
        rangeUnderflow: v.rangeUnderflow,
        stepMismatch: v.stepMismatch,
        tooLong: v.tooLong,
        tooShort: v.tooShort,
        typeMismatch: v.typeMismatch,
        valueMissing: v.valueMissing,
        valid: v.valid as boolean | null,
        message: el.validationMessage,
      };
      if (
        computed.valueMissing &&
        !markedDirty &&
        !computed.badInput &&
        !computed.customError &&
        !computed.patternMismatch &&
        !computed.rangeOverflow &&
        !computed.rangeUnderflow &&
        !computed.stepMismatch &&
        !computed.tooLong &&
        !computed.tooShort &&
        !computed.typeMismatch
      ) {
        computed.valid = true;
        computed.valueMissing = false;
        computed.message = '';
      }
      return computed;
    }
    return { ...DEFAULT_VALIDITY_STATE, valid: true, message: '' };
  }

  function applyValidationResult(
    val: unknown,
    nativeState: FieldValidityData['state'] & { message: string },
    customResult: string | string[] | null | void,
  ): void {
    const customErrors = Array.isArray(customResult)
      ? customResult.filter(Boolean)
      : customResult
        ? [customResult]
        : [];
    const hasCustomError = customErrors.length > 0;
    const isNativeValid = nativeState.valid !== false;
    const isValid = isNativeValid && !hasCustomError;

    const errors: string[] = [];
    if (!isNativeValid && nativeState.message) {
      errors.push(nativeState.message);
    }
    errors.push(...customErrors);

    const nextState: FieldValidityData['state'] = {
      badInput: nativeState.badInput,
      customError: nativeState.customError || hasCustomError,
      patternMismatch: nativeState.patternMismatch,
      rangeOverflow: nativeState.rangeOverflow,
      rangeUnderflow: nativeState.rangeUnderflow,
      stepMismatch: nativeState.stepMismatch,
      tooLong: nativeState.tooLong,
      tooShort: nativeState.tooShort,
      typeMismatch: nativeState.typeMismatch,
      valueMissing: nativeState.valueMissing,
      valid: isValid,
    };

    validityData = {
      state: nextState,
      error: errors[0] ?? '',
      errors,
      value: val,
      initialValue: validityData.initialValue,
    };
  }

  function commit(value: unknown, revalidate = false): Promise<void> | void {
    if (disabled) {
      return;
    }

    validationCommitId += 1;
    const commitId = validationCommitId;

    const targetEl = resolveRepresentativeInput();

    if (revalidate) {
      if (valid !== false || !targetEl) {
        return;
      }
      if (!targetEl.validity.valueMissing) {
        applyValidationResult(value, { ...DEFAULT_VALIDITY_STATE, valid: true, message: '' }, null);
        return;
      }
    }

    debounceTimeout.clear();

    const nativeState = readNativeValidity(targetEl);

    if (!validateProp) {
      applyValidationResult(value, nativeState, null);
      return;
    }

    const result = validateProp(value, formContext.getFormValues());
    if (result && typeof (result as Promise<any>).then === 'function') {
      return (result as Promise<string | string[] | null | void>).then((resolved) => {
        if (commitId !== validationCommitId) {
          return;
        }
        applyValidationResult(value, readNativeValidity(resolveRepresentativeInput()), resolved);
      });
    }
    applyValidationResult(value, nativeState, result as string | string[] | null | void);
  }

  function change(value: unknown, cancelPending = false): void {
    debounceTimeout.clear();
    validationCommitId += 1;
    if (cancelPending) {
      return;
    }

    const validateOnChange = shouldValidateOnChange();
    if (validateOnChange && value !== '' && validationDebounceTime > 0) {
      debounceTimeout.start(validationDebounceTime, () => {
        void commit(value);
      });
    } else {
      void commit(value, !validateOnChange);
    }
  }

  function getCurrentValue(): unknown {
    const reg = getActiveControlRegistration();
    if (reg) {
      return reg.getValue ? reg.getValue() : reg.value;
    }
    const el = resolveRepresentativeInput();
    if (el && 'value' in el) {
      return el.value;
    }
    return null;
  }

  /**
   * Imperatively validates this field (accessible via `bind:this`).
   */
  export function validate(): void {
    markedDirty = true;
    void commit(getCurrentValue(), false);
  }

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
        controlRegistrations.delete(source);
        return;
      }
      controlRegistrations.set(source, registration);
      if (validityData.initialValue === null && registration.value !== undefined) {
        validityData = { ...validityData, initialValue: registration.value };
      }
    });
  }

  // Register field with ancestor Form
  $effect(() => {
    const fieldName = name;
    return formContext.registerField(fieldRegistrationId, {
      name: fieldName,
      validate,
      getValue: getCurrentValue,
      getControlEl: () =>
        getActiveControlRegistration()?.controlRef.current ??
        getInputControl() ??
        inputRef.current,
      getValidityData: () => ({
        state: { valid },
        errors: effectiveValidityData.errors,
      }),
    });
  });

  setFieldRootContext({
    get invalid() {
      return invalid;
    },
    get name() {
      return name;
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
      return effectiveValidityData;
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
      if (v) {
        markedDirty = true;
      }
      if (dirtyProp === undefined) {
        untrack(() => {
          dirtyInternal = v;
        });
      }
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
