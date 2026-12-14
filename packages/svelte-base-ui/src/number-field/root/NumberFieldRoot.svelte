<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden, visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import {
    numberFieldStateAttributesMapping,
    setNumberFieldContext,
    type EventWithOptionalKeyState,
    type IncrementValueParameters,
  } from '../NumberFieldContext.svelte.js';
  import {
    BASE_NON_NUMERIC_SYMBOLS,
    formatNumber,
    getFormatParts,
    getNumberLocaleDetails,
    MINUS_SIGNS_WITH_ASCII,
    PERCENTAGES,
    PERMILLE,
    PLUS_SIGNS_WITH_ASCII,
    SPACE_SEPARATOR_RE,
  } from '../utils/parse.js';
  import {
    toValidatedNumber,
    type NumberFormatOptionsWithRounding,
  } from '../utils/validate.js';
  import type {
    NumberFieldRootChangeEventDetails,
    NumberFieldRootCommitEventDetails,
    NumberFieldRootProps,
    NumberFieldRootState,
  } from '../types.js';

  let {
    id: idProp,
    value = $bindable<number | null | undefined>(),
    defaultValue = null,
    min,
    max,
    step: stepProp = 1,
    smallStep = 0.1,
    largeStep = 10,
    required = false,
    disabled: disabledProp = false,
    readOnly = false,
    form,
    name: nameProp,
    allowWheelScrub = false,
    snapOnStep = false,
    allowOutOfRange = false,
    format,
    locale,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    onValueChange,
    onValueCommitted: onValueCommittedProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: NumberFieldRootProps = $props();

  const field = useFieldRootContext();
  const formCtx = useFormContext();
  const generatedId = $props.id();
  const getId = createLabelableId({ id: () => idProp, defaultId: generatedId });

  const disabled = $derived(field.disabled || disabledProp);
  const name = $derived(field.name ?? nameProp);
  const step = $derived(stepProp === 'any' ? 1 : stepProp);

  const minWithDefault = $derived(min ?? Number.MIN_SAFE_INTEGER);
  const maxWithDefault = $derived(max ?? Number.MAX_SAFE_INTEGER);
  const minWithZeroDefault = $derived(min ?? 0);

  const valueState = createControllableState<number | null>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'NumberField',
    state: 'value',
  });

  const valueRef: { current: number | null } = {
    current: untrack(() => valueState.current),
  };

  let inputValue = $state<string>(
    untrack(() => formatNumber(valueState.current, locale, format)),
  );
  let inputMode = $state<'numeric' | 'decimal' | 'text'>('numeric');
  let inputElement = $state.raw<HTMLInputElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  let isScrubbing = $state(false);

  let allowInputSync = true;
  let lastChangedValue: number | null = null;
  let hasPendingCommit = false;

  // Keep valueRef in sync with reactive valueState.current
  $effect.pre(() => {
    valueRef.current = valueState.current;
  });

  // Dynamic inputMode on iOS: numeric keyboard lacks minus key, so use 'text' when negatives allowed
  $effect.pre(() => {
    const minVal = minWithDefault;
    if (!platform.os.ios) {
      return;
    }
    inputMode = minVal >= 0 ? 'decimal' : 'text';
  });

  // Keep inputValue formatted whenever committed value / locale / format changes
  // (skipped while user is actively typing, i.e. allowInputSync === false)
  $effect.pre(() => {
    const val = valueState.current;
    const formatted = formatNumber(val, locale, format);
    if (!allowInputSync) {
      return;
    }
    if (formatted !== untrack(() => inputValue)) {
      inputValue = formatted;
    }
  });

  // Field filled state tracking
  $effect.pre(() => {
    field.setFilled(valueState.current !== null);
  });

  // Point field.validation.inputRef to the hidden <input type="number"> for native HTML validation
  $effect.pre(() => {
    field.validation.inputRef.current = hiddenInputEl ?? inputElement;
  });

  function getAllowedNonNumericKeys(): Set<string> {
    const parts = getFormatParts(locale, format);

    const keys = new Set<string>(BASE_NON_NUMERIC_SYMBOLS);
    const addAll = (chars: readonly string[]) => chars.forEach((char) => keys.add(char));

    const decimal =
      parts.find((part) => part.type === 'decimal')?.value ??
      getNumberLocaleDetails(locale, format).decimal;
    keys.add(decimal);

    parts.forEach((part) => {
      if (
        part.type === 'integer' ||
        part.type === 'fraction' ||
        part.type === 'exponentInteger' ||
        part.type === 'compact'
      ) {
        return;
      }
      addAll(Array.from(part.value));
      if (SPACE_SEPARATOR_RE.test(part.value)) {
        keys.add(' ');
      }
    });

    const formatStyle = format?.style;
    const allowPercentSymbols =
      formatStyle === 'percent' || (formatStyle === 'unit' && format?.unit === 'percent');
    const allowPermilleSymbols =
      formatStyle === 'percent' || (formatStyle === 'unit' && format?.unit === 'permille');

    if (allowPercentSymbols) {
      addAll(PERCENTAGES);
    }
    if (allowPermilleSymbols) {
      addAll(PERMILLE);
    }

    addAll(PLUS_SIGNS_WITH_ASCII);
    if (minWithDefault < 0 || allowOutOfRange) {
      addAll(MINUS_SIGNS_WITH_ASCII);
    }

    return keys;
  }

  function getStepAmount(event?: EventWithOptionalKeyState): number {
    if (event?.altKey) {
      return smallStep;
    }
    if (event?.shiftKey) {
      return largeStep;
    }
    return step;
  }

  function onValueCommitted(
    nextValue: number | null,
    eventDetails: NumberFieldRootCommitEventDetails,
  ): void {
    hasPendingCommit = false;
    onValueCommittedProp?.(nextValue, eventDetails);
  }

  function focusInput(): void {
    const input = inputElement;
    if (!input) return;
    const length = input.value.length;
    try {
      input.setSelectionRange(length, length);
    } catch {
      // Some input types do not support setSelectionRange
    }
    input.focus();
  }

  function setValue(
    unvalidatedValue: number | null,
    details: NumberFieldRootChangeEventDetails,
  ): boolean {
    const eventWithOptionalKeyState = details.event as EventWithOptionalKeyState | undefined;
    const dir = details.direction;

    const isInputReason = details.reason.startsWith('input-') || details.reason === REASONS.none;
    const shouldClampValue = !allowOutOfRange || !isInputReason;

    const validatedValue = toValidatedNumber(
      unvalidatedValue,
      dir ? getStepAmount(eventWithOptionalKeyState) * dir : undefined,
      minWithDefault,
      maxWithDefault,
      minWithZeroDefault,
      format as NumberFormatOptionsWithRounding | undefined,
      snapOnStep,
      eventWithOptionalKeyState?.altKey ?? false,
      shouldClampValue,
    );

    const current = valueState.current;
    const shouldFireChange =
      validatedValue !== current ||
      (isInputReason && (unvalidatedValue !== current || !allowInputSync));

    if (shouldFireChange) {
      onValueChange?.(validatedValue, details);

      if (details.isCanceled) {
        return false;
      }

      const accepted = valueState.set(validatedValue);
      if (accepted) {
        valueRef.current = validatedValue;
        // Keep hidden input DOM value immediately in sync for synchronous native validity checks
        if (hiddenInputEl) {
          hiddenInputEl.value = validatedValue === null ? '' : String(validatedValue);
        }
      }
      field.setDirty(validatedValue !== field.validityData.initialValue);
      hasPendingCommit = true;
    }

    lastChangedValue = validatedValue;

    if (allowInputSync) {
      inputValue = formatNumber(validatedValue, locale, format);
    }

    return shouldFireChange;
  }

  function incrementValue(amount: number, params: IncrementValueParameters): boolean {
    const { direction, currentValue, event, reason } = params;
    const prevValue = currentValue == null ? valueRef.current : currentValue;

    if (typeof prevValue !== 'number') {
      // Seed an empty field with 0 (clamped to range, without directional snapping)
      return setValue(0, createChangeEventDetails(reason, event));
    }

    return setValue(
      prevValue + amount * direction,
      createChangeEventDetails(reason, event, undefined, {
        direction,
      }),
    );
  }

  const componentState = $derived<NumberFieldRootState>({
    ...field.state,
    value: valueState.current,
    inputValue,
    required,
    disabled,
    readOnly,
    scrubbing: isScrubbing,
  });

  setNumberFieldContext({
    get id() {
      return getId();
    },
    get name() {
      return name;
    },
    get nameProp() {
      return nameProp;
    },
    get value() {
      return valueState.current;
    },
    valueRef,
    get inputValue() {
      return inputValue;
    },
    get inputMode() {
      return inputMode;
    },
    get min() {
      return min;
    },
    get max() {
      return max;
    },
    get minWithDefault() {
      return minWithDefault;
    },
    get maxWithDefault() {
      return maxWithDefault;
    },
    get step() {
      return step;
    },
    get smallStep() {
      return smallStep;
    },
    get largeStep() {
      return largeStep;
    },
    get required() {
      return required;
    },
    get disabled() {
      return disabled;
    },
    get readOnly() {
      return readOnly;
    },
    get allowWheelScrub() {
      return allowWheelScrub;
    },
    get snapOnStep() {
      return snapOnStep;
    },
    get allowOutOfRange() {
      return allowOutOfRange;
    },
    get format() {
      return format;
    },
    get locale() {
      return locale;
    },
    get isScrubbing() {
      return isScrubbing;
    },
    get state() {
      return componentState;
    },
    get inputElement() {
      return inputElement;
    },
    get allowInputSync() {
      return allowInputSync;
    },
    set allowInputSync(val: boolean) {
      allowInputSync = val;
    },
    get lastChangedValue() {
      return lastChangedValue;
    },
    set lastChangedValue(val: number | null) {
      lastChangedValue = val;
    },
    get hasPendingCommit() {
      return hasPendingCommit;
    },
    set hasPendingCommit(val: boolean) {
      hasPendingCommit = val;
    },
    getStepAmount,
    getAllowedNonNumericKeys,
    focusInput,
    setInputElement(el) {
      untrack(() => {
        inputElement = el;
      });
    },
    setInputValue(val) {
      inputValue = val;
    },
    setIsScrubbing(val) {
      isScrubbing = val;
    },
    incrementValue,
    setValue,
    onValueCommitted,
  });

  function handleHiddenInputChange(event: Event): void {
    if (event.defaultPrevented || disabled || readOnly) {
      return;
    }

    const target = event.currentTarget as HTMLInputElement;
    const nextValue = target.valueAsNumber;
    const parsedValue = Number.isNaN(nextValue) ? null : nextValue;
    const details = createChangeEventDetails(REASONS.none, event);

    setValue(parsedValue, details);
    formCtx.clearErrors(name);
    field.validation.change(lastChangedValue ?? parsedValue);
  }

  const hiddenInputAttachment = (node: HTMLInputElement) => {
    untrack(() => {
      hiddenInputEl = node;
      inputRef = node;
    });

    // Mirror React's controlled `<input value={...}>` semantics by syncing the `value` content
    // attribute as well as the IDL property. In HTML, `<input type="number">` uses the `value`
    // content attribute as its step base when `min` is omitted, preventing spurious `stepMismatch`
    // errors for fractional values like `54.5` with the default `step={1}`.
    $effect.pre(() => {
      const nextVal = valueState.current === null ? '' : String(valueState.current);
      if (node.getAttribute('value') !== nextVal) {
        node.setAttribute('value', nextVal);
      }
      if (node.value !== nextVal) {
        node.value = nextVal;
      }
    });

    return () => {
      untrack(() => {
        if (hiddenInputEl === node) {
          hiddenInputEl = null;
          inputRef = null;
        }
      });
    };
  };

  const hiddenValidationProps = $derived(
    field.validation.getValidationProps(disabled, {
      onfocus: () => focusInput(),
      onchange: handleHiddenInputChange,
    }),
  );

  const renderProps = $derived([restProps]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
<input
  {@attach hiddenInputAttachment}
  {...(hiddenValidationProps as Record<string, any>)}
  type="number"
  {form}
  {name}
  value={valueState.current ?? ''}
  {min}
  {max}
  step={stepProp}
  {disabled}
  readonly={readOnly}
  {required}
  tabindex={-1}
  aria-hidden="true"
  style={serializeStyle(name ? visuallyHiddenInput : visuallyHidden)}
/>
