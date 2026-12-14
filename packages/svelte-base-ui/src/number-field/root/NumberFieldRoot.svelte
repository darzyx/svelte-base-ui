<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { platform } from '../../utils/platform/index.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden, visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import {
    numberFieldStateAttributesMapping,
    setNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import { formatNumber, roundToPrecision } from '../parse.js';
  import type {
    NumberFieldChangeEventReason,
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
    onValueCommitted,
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

  const valueState = createControllableState<number | null>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'NumberField',
    state: 'value',
  });

  let inputValue = $state<string>(
    untrack(() => formatNumber(valueState.current, locale, format)),
  );
  let inputMode = $state<'numeric' | 'decimal' | 'text'>('numeric');
  let inputElement = $state.raw<HTMLInputElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  let isScrubbing = $state(false);
  let scrubCursorPosition = $state.raw<{ x: number; y: number } | null>(null);
  let scrubDirection = $state<'horizontal' | 'vertical'>('horizontal');

  let allowInputSync = true;
  let lastChangedValue: number | null = untrack(() => valueState.current);
  let hasPendingCommit = false;

  // Dynamic inputMode on iOS: numeric keyboard lacks minus key, so use 'text' when negatives allowed
  $effect.pre(() => {
    const minVal = min ?? Number.MIN_SAFE_INTEGER;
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

  const fieldControlRef: { current: HTMLElement | null } = { current: null };

  // Field registration & state tracking
  $effect.pre(() => {
    field.setFilled(valueState.current !== null);
  });

  createRegisterFieldControl({
    controlRef: fieldControlRef,
    id: getId,
    value: () => valueState.current,
    getFormValue: () => valueState.current,
    enabled: () => !disabled,
    name: () => nameProp,
  });

  $effect.pre(() => {
    fieldControlRef.current = hiddenInputEl ?? inputElement;
    field.validation.inputRef.current = hiddenInputEl ?? inputElement;
  });

  let prevTrackedValue = untrack(() => valueState.current);
  $effect.pre(() => {
    const current = valueState.current;
    if (current === prevTrackedValue) return;
    prevTrackedValue = current;
    formCtx.clearErrors(name);
    field.setDirty(current !== field.validityData.initialValue);
    field.validation.change(current);
  });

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

  function validateValue(raw: number | null, shouldClamp: boolean): number | null {
    if (raw === null || Number.isNaN(raw)) {
      return null;
    }
    let next = raw;
    if (shouldClamp) {
      next = clamp(next, min ?? -Infinity, max ?? Infinity);
    }
    return Object.is(next, -0) ? 0 : next;
  }

  function setValue(
    nextValue: number | null,
    options: {
      reason: NumberFieldChangeEventReason;
      event?: Event;
      direction?: 1 | -1;
      commit?: boolean;
    },
  ): { applied: boolean; canceled: boolean; value: number | null } {
    // Only allow out-of-range values for direct text entry; step-based interactions still clamp.
    const isInputReason = options.reason.startsWith('input-') || options.reason === REASONS.none;
    const shouldClamp = !allowOutOfRange || !isInputReason;
    const validated = validateValue(nextValue, shouldClamp);

    const current = valueState.current;
    const shouldFireChange =
      validated !== current || (isInputReason && (nextValue !== current || !allowInputSync));

    if (!shouldFireChange) {
      lastChangedValue = validated;
      if (allowInputSync) {
        inputValue = formatNumber(validated, locale, format);
      }
      return { applied: false, canceled: false, value: validated };
    }

    const details = createChangeEventDetails(options.reason, options.event, undefined, {
      direction: options.direction,
    });
    onValueChange?.(validated, details);
    if (details.isCanceled) {
      return { applied: false, canceled: true, value: current };
    }

    valueState.set(validated);
    lastChangedValue = validated;
    hasPendingCommit = true;

    if (allowInputSync) {
      inputValue = formatNumber(validated, locale, format);
    }

    if (options.commit) {
      hasPendingCommit = false;
      onValueCommitted?.(validated, createGenericEventDetails(options.reason, options.event));
    }
    return { applied: true, canceled: false, value: validated };
  }

  function incrementValue(
    amount: number,
    options: {
      direction: 1 | -1;
      reason: NumberFieldChangeEventReason;
      event?: Event;
      commit?: boolean;
    },
  ): boolean {
    const current = valueState.current;
    const base = min ?? 0;

    if (current === null) {
      // Upstream NumberFieldRoot.tsx:286-291: seed an empty field with 0 (clamped to range)
      return setValue(0, {
        reason: options.reason,
        event: options.event,
        commit: options.commit,
      }).applied;
    }

    let next: number;
    if (snapOnStep && amount > 0) {
      const stepsFromBase = (current - base) / amount;
      const snappedSteps =
        options.direction > 0 ? Math.floor(stepsFromBase) + 1 : Math.ceil(stepsFromBase) - 1;
      next = roundToPrecision(base + snappedSteps * amount, amount);
    } else {
      next = roundToPrecision(current + options.direction * amount, amount);
    }

    return setValue(next, options).applied;
  }

  function commitCurrentValue(reason: NumberFieldChangeEventReason, event?: Event): void {
    hasPendingCommit = false;
    onValueCommitted?.(valueState.current, createGenericEventDetails(reason, event));
  }

  function syncInputFromValue(): void {
    inputValue = formatNumber(valueState.current, locale, format);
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
    get value() {
      return valueState.current;
    },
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
    get scrubCursorPosition() {
      return scrubCursorPosition;
    },
    get scrubDirection() {
      return scrubDirection;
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
    focusInput,
    setInputElement(el) {
      untrack(() => {
        inputElement = el;
      });
    },
    setInputValue(val) {
      inputValue = val;
    },
    setScrubbing(val) {
      isScrubbing = val;
    },
    setScrubCursorPosition(pos) {
      scrubCursorPosition = pos;
    },
    setScrubDirection(dir) {
      scrubDirection = dir;
    },
    incrementValue,
    setValue,
    commitCurrentValue,
    syncInputFromValue,
    markTouched() {
      field.setTouched(true);
    },
    setFocused(val) {
      field.setFocused(val);
    },
  });

  const hiddenInputAttachment = (node: HTMLInputElement) => {
    untrack(() => {
      hiddenInputEl = node;
      inputRef = node;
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
  <input
    {@attach hiddenInputAttachment}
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
    onfocus={() => focusInput()}
    style={serializeStyle(name ? visuallyHiddenInput : visuallyHidden)}
  />
</Render>
