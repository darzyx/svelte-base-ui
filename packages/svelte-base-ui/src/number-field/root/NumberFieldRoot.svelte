<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden, visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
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
  let inputElement = $state.raw<HTMLInputElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  let isScrubbing = $state(false);
  let scrubCursorPosition = $state.raw<{ x: number; y: number } | null>(null);
  let scrubDirection = $state<'horizontal' | 'vertical'>('horizontal');

  // Keep inputValue formatted whenever committed value / locale / format changes
  let lastSyncedValue = untrack(() => valueState.current);
  $effect.pre(() => {
    const val = valueState.current;
    const formatted = formatNumber(val, locale, format);
    if (val !== lastSyncedValue) {
      lastSyncedValue = val;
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

  function validateValue(raw: number | null): number | null {
    if (raw === null || Number.isNaN(raw)) {
      return null;
    }
    let next = raw;
    if (!allowOutOfRange) {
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
  ): boolean {
    const validated = validateValue(nextValue);
    if (validated === valueState.current) {
      return false;
    }

    const details = createChangeEventDetails(options.reason, options.event, undefined, {
      direction: options.direction,
    });
    onValueChange?.(validated, details);
    if (details.isCanceled) {
      return false;
    }

    valueState.set(validated);
    inputValue = formatNumber(validated, locale, format);
    lastSyncedValue = validated;

    if (options.commit) {
      onValueCommitted?.(validated, createGenericEventDetails(options.reason, options.event));
    }
    return true;
  }

  function incrementValue(
    amount: number,
    options: {
      direction: 1 | -1;
      reason: NumberFieldChangeEventReason;
      event?: Event;
      commit?: boolean;
    },
  ): number | null {
    const current = valueState.current;
    const base = min ?? 0;
    let next: number;

    if (current === null) {
      next = options.direction > 0 ? (min ?? 0) : (max ?? 0);
    } else if (snapOnStep && amount > 0) {
      const stepsFromBase = (current - base) / amount;
      const snappedSteps =
        options.direction > 0 ? Math.floor(stepsFromBase) + 1 : Math.ceil(stepsFromBase) - 1;
      next = roundToPrecision(base + snappedSteps * amount, amount);
    } else {
      next = roundToPrecision(current + options.direction * amount, amount);
    }

    const validated = validateValue(next);
    setValue(validated, options);
    return validated;
  }

  function commitCurrentValue(reason: NumberFieldChangeEventReason, event?: Event): void {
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

  const renderProps = $derived([
    {
      role: 'group',
    },
    restProps,
  ]);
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
    style={serializeStyle(name ? visuallyHiddenInput : visuallyHidden)}
  />
</Render>
