<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../use-render/index.js';
  import { createControllableState } from '../internals/createControllableState.svelte.js';
  import {
    createRegisterFieldControl,
    isEligibleInput,
    useFieldRootContext,
  } from '../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../internals/field-constants/index.js';
  import { useFormContext } from '../internals/form-context/index.js';
  import {
    createLabelableId,
    useLabelableContext,
  } from '../internals/labelable-provider/index.js';
  import { areArraysEqual } from '../utils/areArraysEqual.js';
  import { EMPTY_ARRAY } from '../utils/empty.js';
  import { createCheckboxGroupParent } from './createCheckboxGroupParent.svelte.js';
  import { setCheckboxGroupContext } from './CheckboxGroupContext.svelte.js';
  import type {
    CheckboxGroupChangeEventDetails,
    CheckboxGroupProps,
    CheckboxGroupState,
  } from './types.js';

  let {
    allValues,
    value = $bindable<string[] | undefined>(),
    defaultValue: defaultValueProp,
    disabled: disabledProp = false,
    id: idProp,
    onValueChange,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: CheckboxGroupProps = $props();

  const generatedId = $props.id();
  const field = useFieldRootContext();
  const labelable = useLabelableContext();
  const form = useFormContext();

  const disabled = $derived(field.disabled || disabledProp);

  const valueState = createControllableState<string[]>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => (defaultValueProp ? [...defaultValueProp] : []),
    name: 'CheckboxGroup',
    state: 'value',
  });

  function setValue(next: string[], eventDetails: CheckboxGroupChangeEventDetails): void {
    onValueChange?.(next, eventDetails);
    if (eventDetails.isCanceled) {
      return;
    }
    valueState.set(next);
  }

  const parent = createCheckboxGroupParent({
    getAllValues: () => allValues,
    getValue: () => valueState.current,
    onValueChange: setValue,
  });

  // The group is the field's control and takes its name from `aria-labelledby`.
  createLabelableId({
    id: () => null,
    defaultId: `${generatedId}-lbl-ctrl`,
  });

  const controlRef = {
    get current() {
      return field.validation.getInputControl();
    },
  };

  function getFormValue(): string[] {
    const formElement = form.elementRef.current;
    if (!formElement) {
      return valueState.current;
    }
    const successfulValues = new Set<string>();
    for (const [input, registration] of field.validation.registeredInputs) {
      if (
        registration.value !== undefined &&
        input.checked &&
        isEligibleInput(input, formElement)
      ) {
        successfulValues.add(registration.value);
      }
    }
    return valueState.current.filter((inputValue) => successfulValues.has(inputValue));
  }

  createRegisterFieldControl({
    controlRef,
    id: () => idProp ?? generatedId,
    value: () => valueState.current,
    getFormValue,
    enabled: () => Boolean(field.name) && !disabled,
    name: () => field.name,
  });

  $effect.pre(() => {
    field.setFilled(valueState.current.length > 0);
  });

  let prevValue = untrack(() => valueState.current);
  $effect.pre(() => {
    const current = valueState.current;
    if (current !== prevValue) {
      prevValue = current;
      if (field.name) {
        form.clearErrors(field.name);
      }
      const initialValue = Array.isArray(field.validityData.initialValue)
        ? (field.validityData.initialValue as readonly string[])
        : EMPTY_ARRAY;
      field.setDirty(!areArraysEqual(current, initialValue));
      field.validation.change(current);
    }
  });

  setCheckboxGroupContext({
    get value() {
      return valueState.current;
    },
    get defaultValue() {
      return defaultValueProp;
    },
    setValue,
    get allValues() {
      return allValues;
    },
    parent,
    get disabled() {
      return disabled;
    },
    get validation() {
      return field.validation;
    },
    registerControlId: labelable.registerControlId,
  });

  const componentState = $derived<CheckboxGroupState>({
    ...field.state,
    disabled,
  });

  const renderProps = $derived([
    {
      id: idProp,
      role: 'group',
      'aria-labelledby': labelable.labelId,
    },
    restProps,
    (props: Record<PropertyKey, any>) => labelable.getDescriptionProps(props),
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  props={renderProps}
>
  {@render children?.()}
</Render>
