<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { serializeStyle } from '../../utils/style.js';
  import {
    visuallyHiddenInput,
    visuallyHiddenInputPinned,
  } from '../../utils/visuallyHidden.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { activeElement, contains } from '../../utils/shadowDom.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { handleHiddenInputInvalid } from '../../internals/handleHiddenInputInvalid.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import {
    createAriaLabelledBy,
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { otpRootStateAttributesMapping, setOTPFieldContext } from '../OTPFieldContext.svelte.js';
  import {
    getOTPValidationConfig,
    normalizeOTPValue,
    normalizeOTPValueWithDetails,
  } from '../otp.js';
  import type {
    OTPFieldRootChangeEventDetails,
    OTPFieldRootCompleteEventDetails,
    OTPFieldRootInvalidEventDetails,
    OTPFieldRootProps,
    OTPFieldRootState,
  } from '../types.js';

  let {
    id: idProp,
    'aria-describedby': ariaDescribedByProp,
    'aria-labelledby': ariaLabelledByProp,
    autoComplete = 'one-time-code',
    value = $bindable<string | undefined>(),
    defaultValue = '',
    onValueChange,
    onValueComplete,
    onValueInvalid,
    form,
    length,
    autoSubmit = false,
    mask = false,
    inputMode: inputModeProp,
    validationType = 'numeric',
    normalizeValue,
    disabled: disabledProp = false,
    readOnly = false,
    required = false,
    name: nameProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: OTPFieldRootProps = $props();

  const field = useFieldRootContext();
  const formCtx = useFormContext();
  const labelable = useLabelableContext();

  const generatedId = $props.id();
  const labelBaseId = `${generatedId}-lbl`;
  const getId = createLabelableId({ id: () => idProp, defaultId: generatedId });

  const disabled = $derived(field.disabled || disabledProp);
  const name = $derived(field.name ?? nameProp);

  const valueState = createControllableState<string>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'OTPField',
    state: 'value',
  });

  const validationConfig = $derived(getOTPValidationConfig(validationType));
  const pattern = $derived(validationConfig?.slotPattern);
  const hiddenInputPattern = $derived(validationConfig?.getRootPattern(length));
  const inputMode = $derived(inputModeProp ?? validationConfig?.inputMode);
  const hasValidLength = $derived(Number.isInteger(length) && length > 0);

  const normalizedValue = $derived(
    normalizeOTPValue(valueState.current, length, validationType, normalizeValue),
  );
  const filled = $derived(normalizedValue !== '');

  let rootEl = $state.raw<HTMLElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  let registeredInputs = $state.raw<HTMLInputElement[]>([]);
  const fieldControlRef: { current: HTMLElement | null } = {
    get current() {
      return registeredInputs[0] ?? null;
    },
  };
  let renderSlotCounter = 0;

  function assignRenderIndex(): number {
    return renderSlotCounter++;
  }

  let focusedIndex = $state(
    untrack(() => Math.min(normalizedValue.length, Math.max(length - 1, 0))),
  );
  let focused = $state(false);
  let pendingFocus: { index: number; value: string } | null = null;
  let pendingComplete: { value: string; eventDetails: OTPFieldRootCompleteEventDetails } | null =
    null;

  const activeIndex = $derived(
    focused
      ? Math.min(focusedIndex, Math.max(length - 1, 0))
      : Math.min(normalizedValue.length, Math.max(length - 1, 0)),
  );

  const getAriaLabelledBy = createAriaLabelledBy({
    explicitAriaLabelledBy: () => ariaLabelledByProp ?? undefined,
    labelId: () => labelable.labelId,
    getLabelSource: () => registeredInputs[0] ?? null,
    enableFallback: () => true,
    labelSourceId: getId,
    ariaLabel: () => restProps['aria-label'] as string | undefined,
    baseId: labelBaseId,
  });

  const ariaLabelledBy = $derived(getAriaLabelledBy());
  const inputAriaLabelledBy = $derived(ariaLabelledByProp == null ? ariaLabelledBy : undefined);
  const fieldDescProps = $derived(labelable.getDescriptionProps({}));
  const ariaDescribedBy = $derived.by(() => {
    const descriptionIds = [ariaDescribedByProp, fieldDescProps['aria-describedby']]
      .join(' ')
      .match(/\S+/g);
    return descriptionIds ? Array.from(new Set(descriptionIds)).join(' ') : undefined;
  });

  $effect.pre(() => {
    field.setFilled(filled);
  });

  // Dev warnings for invalid `length` or slot count mismatch
  let hasWarnedInvalidLength = false;
  let hasWarnedCountMismatch = false;
  $effect(() => {
    const currentLength = length;
    const count = registeredInputs.length;
    if (!Number.isInteger(currentLength) || currentLength <= 0) {
      if (!hasWarnedInvalidLength) {
        hasWarnedInvalidLength = true;
        console.warn(
          `Base UI: <OTPField.Root> \`length\` must be a positive integer. Received \`length={${String(currentLength)}}\`.`,
        );
      }
      return;
    }
    if (count > 0 && count !== currentLength && !hasWarnedCountMismatch) {
      hasWarnedCountMismatch = true;
      const inputWord = count === 1 ? 'input' : 'inputs';
      console.warn(
        `Base UI: <OTPField.Root> \`length\` must match the number of rendered <OTPField.Input /> parts. Received \`length={${currentLength}}\` but rendered ${count} ${inputWord}.`,
      );
    }
  });

  createRegisterFieldControl({
    controlRef: fieldControlRef,
    id: getId,
    value: () => normalizedValue,
    getFormValue: () => normalizedValue,
    enabled: () => !disabled,
    name: () => nameProp,
  });

  function focusInput(index: number): void {
    const targetIndex = clamp(index, 0, Math.max(registeredInputs.length - 1, 0));
    const target = registeredInputs[targetIndex];
    target?.focus();
    target?.select();
  }

  function queueFocusInput(index: number, nextValue: string): void {
    pendingFocus = { index, value: nextValue };
  }

  function requestSubmit(): void {
    let formElement = hiddenInputEl?.form ?? registeredInputs[0]?.form ?? null;
    if (form) {
      const associated = ownerDocument(rootEl).getElementById(form);
      if (associated?.tagName === 'FORM') {
        formElement = associated as HTMLFormElement;
      } else {
        formElement = null;
      }
    }
    if (formElement && typeof formElement.requestSubmit === 'function') {
      formElement.requestSubmit();
    }
  }

  function completeValue(
    completedValue: string,
    eventDetails: OTPFieldRootCompleteEventDetails,
  ): void {
    onValueComplete?.(completedValue, eventDetails);
    if (autoSubmit) {
      requestSubmit();
    }
  }

  let prevValue = untrack(() => normalizedValue);
  $effect(() => {
    const current = normalizedValue;
    if (current === prevValue) return;
    prevValue = current;

    formCtx.clearErrors(name);
    field.setDirty(current !== field.validityData.initialValue);
    field.validation.change(current);

    const pendingFocusVal = pendingFocus;
    pendingFocus = null;
    if (pendingFocusVal?.value === current) {
      focusInput(pendingFocusVal.index);
    }

    // When the value shrinks externally, move focus off slots past the first empty one so typing
    // and Backspace keep working.
    const focusedElement = activeElement(ownerDocument(rootEl));
    if (
      focusedElement &&
      untrack(() => registeredInputs).indexOf(focusedElement as HTMLInputElement) > current.length
    ) {
      focusInput(current.length);
      // Slots may not have their updated indexes yet when leading slots unmount, so sync the
      // tab stop with the redirect target directly.
      focusedIndex = current.length;
    }

    const pendingCompleteVal = pendingComplete;
    pendingComplete = null;
    if (pendingCompleteVal?.value === current) {
      completeValue(current, pendingCompleteVal.eventDetails);
    }
  });

  function setValue(nextValue: string, details: OTPFieldRootChangeEventDetails): string | null {
    const nextNormalized = normalizeOTPValue(nextValue, length, validationType, normalizeValue);
    const canComplete =
      details.reason === REASONS.inputChange || details.reason === REASONS.inputPaste;
    const completeEventDetails =
      canComplete &&
      nextNormalized.length === length &&
      (normalizedValue.length !== length || details.reason === REASONS.inputPaste)
        ? createGenericEventDetails(details.reason, details.event)
        : null;

    if (nextNormalized === normalizedValue) {
      if (completeEventDetails != null) {
        completeValue(nextNormalized, completeEventDetails);
      }
      return null;
    }

    onValueChange?.(nextNormalized, details);
    if (details.isCanceled) {
      return null;
    }

    if (completeEventDetails != null) {
      pendingComplete = { value: nextNormalized, eventDetails: completeEventDetails };
    } else if (nextNormalized.length !== length) {
      pendingComplete = null;
    }

    valueState.set(nextNormalized);
    return nextNormalized;
  }

  function reportValueInvalid(
    invalidValue: string,
    details: OTPFieldRootInvalidEventDetails,
  ): void {
    onValueInvalid?.(invalidValue, details);
  }

  function handleInputFocus(index: number, event: FocusEvent): void {
    if (index > normalizedValue.length) {
      focusInput(Math.min(normalizedValue.length, Math.max(length - 1, 0)));
      return;
    }
    focusedIndex = index;
    focused = true;
    field.setFocused(true);
    (event.currentTarget as HTMLInputElement).select();
  }

  function handleInputBlur(event: FocusEvent): void {
    if (contains(rootEl, event.relatedTarget as Element | null)) {
      return;
    }
    field.setTouched(true);
    focused = false;
    field.setFocused(false);
    if (field.validationMode === 'onBlur') {
      void field.validation.commit(normalizedValue);
    }
  }

  function getInputId(index: number): string | undefined {
    const baseId = getId();
    if (!baseId) return undefined;
    return index === 0 ? baseId : `${baseId}-${index + 1}`;
  }

  function compareDomOrder(a: HTMLInputElement, b: HTMLInputElement): number {
    if (a === b) return 0;
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  }

  function registerInput(element: HTMLInputElement) {
    untrack(() => {
      if (!registeredInputs.includes(element)) {
        registeredInputs = [...registeredInputs, element].sort(compareDomOrder);
      }
    });
    return {
      getIndex: () => {
        const idx = registeredInputs.indexOf(element);
        return idx === -1 ? 0 : idx;
      },
      unregister: () => {
        untrack(() => {
          if (registeredInputs.includes(element)) {
            registeredInputs = registeredInputs.filter((el) => el !== element);
          }
        });
      },
    };
  }

  const componentState = $derived<OTPFieldRootState>({
    ...field.state,
    complete: normalizedValue.length === length,
    disabled,
    filled,
    focused,
    length,
    readOnly,
    required,
    value: normalizedValue,
  });

  setOTPFieldContext({
    get autoComplete() {
      return autoComplete;
    },
    get activeIndex() {
      return activeIndex;
    },
    get disabled() {
      return disabled;
    },
    get form() {
      return form;
    },
    get inputMode() {
      return inputMode;
    },
    get inputAriaLabelledBy() {
      return inputAriaLabelledBy;
    },
    get invalid() {
      return Boolean(field.invalid);
    },
    get length() {
      return length;
    },
    get mask() {
      return mask;
    },
    get pattern() {
      return pattern;
    },
    get readOnly() {
      return readOnly;
    },
    get required() {
      return required;
    },
    get normalizeValue() {
      return normalizeValue;
    },
    get validationType() {
      return validationType;
    },
    get value() {
      return normalizedValue;
    },
    get state() {
      return componentState;
    },
    getInputId,
    assignRenderIndex,
    registerInput,
    focusInput,
    queueFocusInput,
    handleInputFocus,
    handleInputBlur,
    setValue,
    reportValueInvalid,
    setFocused(val) {
      focused = val;
    },
  });

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      rootEl = node;
    });
    return () => {
      untrack(() => {
        if (rootEl === node) {
          rootEl = null;
        }
      });
    };
  };

  const hiddenInputAttachment: Attachment<HTMLInputElement> = (node) => {
    untrack(() => {
      hiddenInputEl = node;
      field.validation.inputRef.current = node;
    });
    const unregisterInput = field.validation.registerInput(node, {
      controlRef: fieldControlRef,
      value: undefined,
    });
    return () => {
      unregisterInput();
      untrack(() => {
        if (hiddenInputEl === node) {
          hiddenInputEl = null;
        }
        if (field.validation.inputRef.current === node) {
          field.validation.inputRef.current = null;
        }
      });
    };
  };

  let handledHiddenByInput = false;

  function handleHiddenInputValue(event: Event, source: 'input' | 'change'): void {
    if (source === 'input') {
      handledHiddenByInput = true;
      queueMicrotask(() => {
        handledHiddenByInput = false;
      });
    } else if (handledHiddenByInput) {
      return;
    }

    if (event.defaultPrevented || disabled || readOnly) {
      if (disabled || readOnly) {
        (event.currentTarget as HTMLInputElement).value = normalizedValue;
      }
      return;
    }
    const target = event.currentTarget as HTMLInputElement;
    const rawValue = target.value;
    const [nextNorm, didReject] = normalizeOTPValueWithDetails(
      rawValue,
      length,
      validationType,
      normalizeValue,
    );
    if (didReject) {
      reportValueInvalid(rawValue, createGenericEventDetails(REASONS.inputChange, event));
    }
    const committed = setValue(nextNorm, createChangeEventDetails(REASONS.inputChange, event));
    if (committed != null && committed !== '') {
      queueFocusInput(committed.length - 1, committed);
    }
    target.value = normalizedValue;
  }

  const hiddenValidationProps = $derived(field.validation.getValidationProps(disabled, {}));

  const renderProps = $derived([
    {
      role: 'group',
      'aria-describedby': ariaDescribedBy,
      'aria-labelledby': ariaLabelledBy,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={otpRootStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={rootAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
{#if hasValidLength}
  <input
    {@attach hiddenInputAttachment}
    {...hiddenValidationProps as Record<string, any>}
    type="text"
    id={getId() && name == null ? `${getId()}-hidden-input` : undefined}
    {form}
    {name}
    value={normalizedValue}
    autocomplete={autoComplete as any}
    inputmode={inputMode}
    minlength={length}
    maxlength={length}
    pattern={hiddenInputPattern}
    {disabled}
    readonly={readOnly}
    {required}
    aria-hidden="true"
    tabindex={-1}
    onfocus={() => focusInput(0)}
    oninput={(e) => handleHiddenInputValue(e, 'input')}
    onchange={(e) => handleHiddenInputValue(e, 'change')}
    oninvalid={handleHiddenInputInvalid}
    style={serializeStyle(name ? visuallyHiddenInput : visuallyHiddenInputPinned)}
  />
{/if}
