<script lang="ts">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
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

  const controlId = createLabelableId(() => idProp ?? undefined, generatedId);
  const disabled = $derived(field.disabled || Boolean(disabledProp));
  const name = $derived(field.name ?? nameProp ?? undefined);

  const valueState = createControllableState<string | number | readonly string[]>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
  });

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const initialVal = untrack(() => String(valueState.current ?? ''));

  $effect.pre(() => {
    const str = String(valueState.current ?? '');
    field.setFilled(str !== '');
  });

  $effect(() => {
    field.registerControl(inputEl, { getValue: () => String(valueState.current ?? '') });
    field.validation.inputRef.current = inputEl;
    return () => {
      if (field.validation.inputRef.current === inputEl) {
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

    valueState.set(nextValue);
    form.clearErrors(name);
    field.setDirty(nextValue !== initialVal);
    field.setFilled(nextValue !== '');

    if (field.shouldValidateOnChange()) {
      void field.validation.commit(nextValue);
    }
  }

  function handleFocus(): void {
    field.setFocused(true);
  }

  function handleBlur(): void {
    field.setTouched(true);
    field.setFocused(false);
    if (field.validationMode === 'onBlur') {
      void field.validation.commit(String(valueState.current ?? ''));
    }
  }

  const internalProps = $derived([
    {
      id: controlId(),
      name,
      disabled,
      value: valueState.current,
      oninput: handleInput,
      onfocus: handleFocus,
      onblur: handleBlur,
    },
    (props: Record<PropertyKey, any>) => labelable.getDescriptionProps(props),
    (props: Record<PropertyKey, any>) => field.validation.getInputValidationProps(props),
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
  {internalProps}
  externalProps={restProps}
/>
