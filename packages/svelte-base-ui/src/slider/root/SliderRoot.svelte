<script lang="ts" generics="Value extends number | readonly number[] = number | readonly number[]">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { areArraysEqual } from '../../utils/areArraysEqual.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { isDev } from '../../utils/env.js';
  import { activeElement, contains } from '../../floating/utils/element.js';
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
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import {
    setSliderRootContext,
    sliderStateAttributesMapping,
  } from '../SliderContext.svelte.js';
  import { asc, getSliderValue, validateMinimumDistance } from '../utils.js';
  import type {
    SliderRootChangeEventDetails,
    SliderRootChangeEventReason,
    SliderRootCommitEventDetails,
    SliderRootProps,
    SliderRootState,
  } from '../types.js';

  function areValuesEqual(
    newValue: number | readonly number[],
    oldValue: number | readonly number[],
  ): boolean {
    return (
      newValue === oldValue ||
      (Array.isArray(newValue) && Array.isArray(oldValue) && areArraysEqual(newValue, oldValue))
    );
  }

  function resolveAriaLabelledBy(
    fieldLabelId: string | undefined,
    localLabelId: string | undefined,
  ): string | undefined {
    if (fieldLabelId && localLabelId && fieldLabelId !== localLabelId) {
      return `${fieldLabelId} ${localLabelId}`;
    }
    return localLabelId ?? fieldLabelId;
  }

  let {
    id: idProp,
    'aria-labelledby': ariaLabelledByProp,
    value = $bindable<Value | undefined>(),
    defaultValue,
    disabled: disabledProp = false,
    format,
    locale,
    max = 100,
    min = 0,
    minStepsBetweenValues = 0,
    form,
    name: nameProp,
    onValueChange,
    onValueCommitted,
    orientation = 'horizontal',
    step = 1,
    largeStep = 10,
    thumbAlignment = 'center',
    thumbCollisionBehavior = 'push',
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SliderRootProps<Value> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const rootLabelId = $derived(`${id}-label`);

  const field = useFieldRootContext();
  const formCtx = useFormContext();
  const labelable = useLabelableContext();

  let labelId = $state<string | undefined>(undefined);
  const ariaLabelledby = $derived(
    ariaLabelledByProp ?? resolveAriaLabelledBy(labelable.labelId, labelId),
  );
  const disabled = $derived(field.disabled || disabledProp);
  const name = $derived(field.name ?? nameProp);

  const valueState = createControllableState<number | readonly number[]>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next as Value;
    },
    defaultValue: () => (defaultValue !== undefined ? defaultValue : min),
    name: 'Slider',
    state: 'value',
  });

  const isArrayValue = $derived(Array.isArray(valueState.current));
  const values = $derived.by<readonly number[]>(() => {
    const raw = valueState.current;
    if (!Array.isArray(raw)) {
      return [clamp(raw as number, min, max)];
    }
    return raw.map((v) => clamp(v, min, max)).sort(asc);
  });

  const fieldValue = $derived(isArrayValue ? values : values[0]!);

  let sliderElement = $state.raw<HTMLElement | null>(null);
  let controlElement = $state.raw<HTMLElement | null>(null);
  let activeThumbIndex = $state(-1);
  let lastUsedThumbIndex = $state(-1);
  let dragging = $state(false);
  const lastChangeReasonRef: { current: SliderRootChangeEventReason } = { current: REASONS.none };
  const pressedThumbIndexRef: { current: number } = { current: -1 };
  const pressedThumbCenterOffsetRef: { current: number | null } = { current: null };
  const pressedValuesRef: { current: readonly number[] | null } = { current: null };

  let registeredThumbs = $state.raw<HTMLElement[]>([]);
  const thumbInputIdMap = new Map<HTMLElement, string | undefined>();
  let thumbInputIdVersion = $state(0);
  const thumbInputIds = $derived.by<readonly string[]>(() => {
    void thumbInputIdVersion;
    const ids: string[] = [];
    for (const el of registeredThumbs) {
      const inputId = thumbInputIdMap.get(el);
      if (inputId) {
        ids.push(inputId);
      }
    }
    return ids;
  });
  let indicatorPosition = $state.raw<[number | undefined, number | undefined]>([
    undefined,
    undefined,
  ]);
  const thumbInputs = new Map<number, HTMLInputElement>();
  let thumbRenderCounter = 0;

  const inset = $derived(thumbAlignment !== 'center');
  const renderBeforeHydration = $derived(thumbAlignment === 'edge');

  function assignThumbRenderIndex(): number {
    return thumbRenderCounter++;
  }

  $effect.pre(() => {
    if (isDev() && min >= max) {
      console.warn('Base UI: Slider `max` must be greater than `min`.');
    }
  });

  // Field registration & dirty/validation tracking
  createRegisterFieldControl({
    controlRef: field.validation.inputRef,
    id: () => id,
    value: () => fieldValue,
    getFormValue: () => fieldValue,
    enabled: () => !disabled,
    name: () => nameProp,
  });

  let prevFieldValue = untrack(() => fieldValue);
  $effect.pre(() => {
    const current = fieldValue;
    if (areValuesEqual(current, prevFieldValue)) {
      return;
    }
    prevFieldValue = current;
    formCtx.clearErrors(name);
    field.validation.change(current);
    const initial = field.validityData.initialValue as number | readonly number[] | undefined;
    const isDirty =
      Array.isArray(current) && Array.isArray(initial)
        ? !areArraysEqual(current, initial)
        : current !== initial;
    field.setDirty(isDirty);
  });

  // Blur focused thumb if slider becomes disabled (Firefox/Safari)
  $effect.pre(() => {
    if (!disabled) return;
    const activeEl = activeElement(ownerDocument(sliderElement));
    if (sliderElement && contains(sliderElement, activeEl)) {
      (activeEl as HTMLElement).blur();
    }
    if (activeThumbIndex !== -1) {
      activeThumbIndex = -1;
    }
  });

  function setActive(index: number): void {
    activeThumbIndex = index;
    if (index !== -1) {
      lastUsedThumbIndex = index;
    }
  }

  function setValue(newValue: number | number[], details: SliderRootChangeEventDetails): boolean {
    if (
      (typeof newValue === 'number' && Number.isNaN(newValue)) ||
      (Array.isArray(newValue) && newValue.some(Number.isNaN))
    ) {
      return false;
    }
    if (areValuesEqual(newValue, valueState.current)) {
      return false;
    }

    // Clone the originating event so `event.target` exposes `{ value, name }` for form
    // libraries without mutating the original DOM event.
    const nativeEvent = details.event;
    if (nativeEvent) {
      const EventConstructor = nativeEvent.constructor as typeof Event;
      const clonedEvent = new EventConstructor(nativeEvent.type, nativeEvent);
      Object.defineProperty(clonedEvent, 'target', {
        writable: true,
        value: { value: newValue, name },
      });
      details.event = clonedEvent;
    }

    onValueChange?.(newValue as any, details);
    if (details.isCanceled) {
      return false;
    }

    lastChangeReasonRef.current = details.reason;
    valueState.set(Array.isArray(newValue) ? newValue.slice() : newValue);
    return true;
  }

  function commitValue(
    committed: number | readonly number[],
    details: SliderRootCommitEventDetails,
  ): void {
    onValueCommitted?.(committed as any, details);
  }

  function handleInputChange(
    valueInput: number,
    index: number,
    event: Event,
    isKeyboard = false,
  ): void {
    const newValue = getSliderValue(valueInput, index, min, max, isArrayValue, values);
    if (!validateMinimumDistance(newValue, step, minStepsBetweenValues)) {
      return;
    }
    const reason = isKeyboard ? REASONS.keyboard : REASONS.inputChange;
    const applied = setValue(
      newValue,
      createChangeEventDetails(reason, event, undefined, { activeThumbIndex: index }),
    );
    field.setTouched(true);
    if (applied) {
      commitValue(newValue, createGenericEventDetails(reason, event));
    }
  }

  function compareDomOrder(a: HTMLElement, b: HTMLElement): number {
    if (a === b) return 0;
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  }

  function registerThumb(element: HTMLElement, explicitIndex?: number, initialInputId?: string) {
    untrack(() => {
      if (initialInputId !== undefined) {
        thumbInputIdMap.set(element, initialInputId);
        thumbInputIdVersion += 1;
      }
      if (!registeredThumbs.includes(element)) {
        registeredThumbs = [...registeredThumbs, element].sort(compareDomOrder);
      }
    });
    return {
      getIndex: () => {
        if (explicitIndex !== undefined) {
          return explicitIndex;
        }
        const idx = registeredThumbs.indexOf(element);
        return idx === -1 ? 0 : idx;
      },
      updateInputId: (inputId: string | undefined) => {
        untrack(() => {
          if (thumbInputIdMap.get(element) !== inputId) {
            thumbInputIdMap.set(element, inputId);
            thumbInputIdVersion += 1;
          }
        });
      },
      unregister: () => {
        untrack(() => {
          if (thumbInputIdMap.delete(element)) {
            thumbInputIdVersion += 1;
          }
          if (registeredThumbs.includes(element)) {
            registeredThumbs = registeredThumbs.filter((el) => el !== element);
          }
        });
      },
    };
  }

  function focusThumb(index: number): void {
    const input = thumbInputs.get(index);
    if (input) {
      input.focus();
      return;
    }
    const thumb = registeredThumbs[index];
    thumb?.focus();
  }

  const componentState = $derived<SliderRootState>({
    ...field.state,
    activeThumbIndex,
    disabled,
    dragging,
    orientation,
    max,
    min,
    minStepsBetweenValues,
    step,
    values,
  });

  setSliderRootContext({
    get id() {
      return id;
    },
    get rootLabelId() {
      return rootLabelId;
    },
    get labelId() {
      return ariaLabelledby;
    },
    get disabled() {
      return disabled;
    },
    get dragging() {
      return dragging;
    },
    get activeThumbIndex() {
      return activeThumbIndex;
    },
    get lastUsedThumbIndex() {
      return lastUsedThumbIndex;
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
    get largeStep() {
      return largeStep;
    },
    get minStepsBetweenValues() {
      return minStepsBetweenValues;
    },
    get orientation() {
      return orientation;
    },
    get isArrayValue() {
      return isArrayValue;
    },
    get values() {
      return values;
    },
    get name() {
      return name;
    },
    get form() {
      return form;
    },
    get format() {
      return format;
    },
    get locale() {
      return locale;
    },
    get thumbAlignment() {
      return thumbAlignment;
    },
    get inset() {
      return inset;
    },
    get renderBeforeHydration() {
      return renderBeforeHydration;
    },
    get indicatorPosition() {
      return indicatorPosition;
    },
    get thumbCollisionBehavior() {
      return thumbCollisionBehavior;
    },
    get state() {
      return componentState;
    },
    get controlElement() {
      return controlElement;
    },
    get thumbElements() {
      return registeredThumbs;
    },
    get thumbInputIds() {
      return thumbInputIds;
    },
    lastChangeReasonRef,
    pressedThumbIndexRef,
    pressedThumbCenterOffsetRef,
    pressedValuesRef,
    get lastChangeReason() {
      return lastChangeReasonRef.current;
    },
    get pressedThumbIndex() {
      return pressedThumbIndexRef.current;
    },
    get pressedThumbCenterOffset() {
      return pressedThumbCenterOffsetRef.current;
    },
    get pressedValues() {
      return pressedValuesRef.current;
    },
    setLabelId(next) {
      untrack(() => {
        labelId = next;
      });
    },
    setControlElement(el) {
      untrack(() => {
        controlElement = el;
      });
    },
    setIndicatorPosition(updater) {
      untrack(() => {
        const next = updater(indicatorPosition);
        if (next[0] !== indicatorPosition[0] || next[1] !== indicatorPosition[1]) {
          indicatorPosition = next;
        }
      });
    },
    setActive,
    setDragging(val) {
      dragging = val;
    },
    setPressedState(idx, offset, vals) {
      pressedThumbIndexRef.current = idx;
      pressedThumbCenterOffsetRef.current = offset;
      pressedValuesRef.current = vals;
    },
    assignThumbRenderIndex,
    registerThumb,
    focusThumb,
    setValue,
    commitValue,
    handleInputChange,
    markTouched() {
      field.setTouched(true);
    },
    getThumbInput(idx) {
      return thumbInputs.get(idx) ?? null;
    },
    registerThumbInput(idx, input) {
      if (input) {
        thumbInputs.set(idx, input);
      } else {
        thumbInputs.delete(idx);
      }
    },
  });

  const rootAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      sliderElement = node;
    });
    return () => {
      untrack(() => {
        if (sliderElement === node) {
          sliderElement = null;
        }
      });
    };
  };

  const renderProps = $derived([
    {
      id,
      role: 'group',
      'aria-labelledby': ariaLabelledby,
    },
    restProps,
    (props: Record<string, any>) => field.validation.getValidationProps(disabled, props),
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={sliderStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={rootAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
