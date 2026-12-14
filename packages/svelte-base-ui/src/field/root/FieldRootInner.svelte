<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import {
    DEFAULT_VALIDITY_STATE,
    setFieldRootContext,
    type FieldRootState,
    type FieldValidation,
    type FieldValidityData,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useFieldsetRootContext } from '../../fieldset/root/FieldsetRootContext.svelte.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createTimeout } from '../../utils/timeout.svelte.js';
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

  const fieldRegistrationId = $props.id();
  const formContext = useFormContext();
  const fieldsetContext = useFieldsetRootContext(true);
  const debounceTimeout = createTimeout();

  const validationMode = $derived(validationModeProp ?? formContext.validationMode);
  const disabled = $derived(Boolean(fieldsetContext?.disabled) || disabledProp);

  let touchedInternal = $state(false);
  let dirtyInternal = $state(false);
  let filled = $state(false);
  let focused = $state(false);

  const touched = $derived(touchedProp ?? touchedInternal);
  const dirty = $derived(dirtyProp ?? dirtyInternal);

  let controlEl = $state.raw<HTMLElement | null>(null);
  let controlGetValue: (() => unknown) | undefined = undefined;
  const inputRef = { current: null as HTMLElement | null };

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

  function shouldValidateOnChange(): boolean {
    return (
      validationMode === 'onChange' ||
      (validationMode === 'onSubmit' && formContext.submitCount > 0)
    );
  }

  function readNativeValidity(el: HTMLElement | null): FieldValidityData['state'] & { message: string } {
    if (
      el &&
      'validity' in el &&
      el.validity &&
      'validationMessage' in el &&
      !(el as HTMLInputElement).disabled
    ) {
      const v = (el as HTMLInputElement).validity;
      return {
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
        valid: v.valid,
        message: (el as HTMLInputElement).validationMessage,
      };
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

  function commit(value: unknown, _revalidate?: boolean): Promise<void> | void {
    if (disabled) {
      return;
    }

    const run = () => {
      const targetEl = inputRef.current ?? controlEl;
      const nativeState = readNativeValidity(targetEl);

      if (!validateProp) {
        applyValidationResult(value, nativeState, null);
        return;
      }

      const result = validateProp(value, formContext.getFormValues());
      if (result && typeof (result as Promise<any>).then === 'function') {
        return (result as Promise<string | string[] | null | void>).then((resolved) => {
          applyValidationResult(value, nativeState, resolved);
        });
      }
      applyValidationResult(value, nativeState, result as string | string[] | null | void);
    };

    if (validationDebounceTime > 0 && validationMode === 'onChange') {
      debounceTimeout.start(validationDebounceTime, () => {
        void run();
      });
      return;
    }

    return run();
  }

  /**
   * Imperatively validates this field (accessible via `bind:this`).
   */
  export function validate(): void {
    const val = controlGetValue
      ? controlGetValue()
      : inputRef.current && 'value' in inputRef.current
        ? (inputRef.current as HTMLInputElement).value
        : null;
    void commit(val, true);
  }

  const validation: FieldValidation = {
    commit,
    getInputValidationProps(props = {}) {
      return {
        ...props,
        'aria-invalid': valid === false ? true : props['aria-invalid'],
      };
    },
    getValidationProps(props = {}) {
      return {
        ...props,
        'aria-invalid': valid === false ? true : props['aria-invalid'],
      };
    },
    inputRef,
  };

  // Register field with ancestor Form
  $effect(() => {
    const fieldName = name;
    return formContext.registerField(fieldRegistrationId, {
      name: fieldName,
      validate,
      getValue: () =>
        controlGetValue
          ? controlGetValue()
          : inputRef.current && 'value' in inputRef.current
            ? (inputRef.current as HTMLInputElement).value
            : null,
      getControlEl: () => controlEl ?? inputRef.current,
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
    setTouched(v) {
      if (touchedProp === undefined) {
        untrack(() => {
          touchedInternal = v;
        });
      }
    },
    setDirty(v) {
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
    setCodependentRefs() {},
    registerControl(el, opts) {
      untrack(() => {
        controlEl = el;
        if (opts?.getValue) {
          controlGetValue = opts.getValue;
          if (validityData.initialValue === null) {
            validityData = { ...validityData, initialValue: opts.getValue() };
          }
        }
      });
    },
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
  externalProps={restProps}
>
  {@render children?.()}
</Render>
