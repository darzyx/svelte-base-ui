<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import {
  createLabelableId,
  useLabelableContext,
} from '../../internals/labelable-provider/index.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import type { FieldControlProps } from '../types.js';

  let {
    id: idProp,
    name: nameProp,
    disabled: disabledProp = false,
    value = $bindable<string | number | readonly string[] | undefined>(),
    defaultValue = '',
    onValueChange,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLInputElement | null | undefined>(),
    ...restProps
  }: FieldControlProps = $props();

  const generatedId = $props.id();
  const field = useFieldRootContext();
  const form = useFormContext();
  const labelable = useLabelableContext();

  const controlId = createLabelableId({
    id: () => idProp ?? undefined,
    defaultId: generatedId,
  });
  const disabled = $derived(field.disabled || Boolean(disabledProp));
  const name = $derived(field.name ?? nameProp ?? undefined);

  const valueState = createControllableState<string | number | readonly string[]>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'FieldControl',
    state: 'value',
  });

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const controlRefObj: { current: HTMLElement | null } = { current: null };
  const initialVal = untrack(() => String(valueState.current ?? ''));

  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => inputEl,
  );

  createRegisterFieldControl({
    controlRef: controlRefObj,
    id: () => controlId(),
    value: () => String(valueState.current ?? ''),
    getFormValue: () => String(valueState.current ?? ''),
    enabled: () => !disabled,
    name: () => nameProp ?? undefined,
  });

  $effect.pre(() => {
    const str = String(valueState.current ?? '');
    field.setFilled(str !== '');
  });

  $effect.pre(() => {
    const el = inputEl;
    controlRefObj.current = el;
    field.validation.inputRef.current = el;
    return () => {
      if (field.validation.inputRef.current === el) {
        field.validation.inputRef.current = null;
      }
    };
  });

  function handleInput(event: BaseUIEvent<Event>): void {
    const target = event.currentTarget as HTMLInputElement;
    const nextValue = target.value;
    const details = createChangeEventDetails(REASONS.none, event);

    onValueChange?.(nextValue, details);
    if (details.isCanceled) {
      target.value = String(valueState.current ?? '');
      return;
    }

    const accepted = valueState.set(nextValue);
    if (!accepted) {
      target.value = String(valueState.current ?? '');
      return;
    }

    form.clearErrors(name);
    field.setDirty(nextValue !== initialVal);
    field.setFilled(nextValue !== '');
    field.validation.change(nextValue);
  }

  function handleFocus(): void {
    setFieldFocused(true);
  }

  function handleBlur(): void {
    field.setTouched(true);
    setFieldFocused(false);
    if (field.validationMode === 'onBlur') {
      void field.validation.commit(String(valueState.current ?? ''));
    }
  }

  const renderProps = $derived([
    {
      id: controlId(),
      name,
      disabled,
      'aria-labelledby': labelable.labelId,
      value: valueState.current,
      oninput: handleInput,
      onfocus: handleFocus,
      onblur: handleBlur,
    },
    restProps,
    (props: Record<PropertyKey, any>) => field.validation.getValidationProps(disabled, props),
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={field.state}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    inputEl = node;
  }}
  props={renderProps}
/>
