<script lang="ts" generics="El extends HTMLElement = HTMLElement">
  import { untrack } from 'svelte';
  import { Render } from '../../use-render/index.js';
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
  import { createTimeout } from '../../utils/timeout.svelte.js';
  import type { BaseUIEvent } from '../../types/index.js';
  import type { FieldControlProps, FieldControlState } from '../types.js';

  const isServer = typeof window === 'undefined';

  let {
    id: idProp,
    name: nameProp,
    disabled: disabledProp = false,
    value = $bindable<string | number | readonly string[] | undefined>(),
    defaultValue,
    onValueChange,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<El | null | undefined>(),
    ...restProps
  }: FieldControlProps<El> = $props();

  const generatedId = $props.id();
  const field = useFieldRootContext();
  const form = useFormContext();
  const labelable = useLabelableContext();
  const enterValidationTimeout = createTimeout();

  const controlId = createLabelableId({
    id: () => idProp ?? undefined,
    defaultId: generatedId,
  });
  const disabled = $derived(field.disabled || Boolean(disabledProp));
  const name = $derived(field.name ?? nameProp ?? undefined);

  const isControlled = $derived(value !== undefined);
  // The DOM value is always a string, so dirty comparisons must serialize the controlled value.
  const serializedValue = $derived(value == null ? undefined : String(value));

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const controlRefObj: { current: HTMLElement | null } = { current: null };
  let lastUncontrolledValue = untrack(() => (defaultValue == null ? '' : String(defaultValue)));

  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => inputEl,
  );

  function getValueFromInput(): string | undefined {
    if (field.validation.inputRef.current) {
      return field.validation.inputRef.current.value;
    }
    if (defaultValue !== undefined) {
      return String(defaultValue);
    }
    return '';
  }

  createRegisterFieldControl({
    controlRef: controlRefObj,
    id: () => controlId(),
    value: () => serializedValue,
    getFormValue: getValueFromInput,
    enabled: () => !disabled,
    name: () => nameProp ?? undefined,
  });

  // Sync filled state after DOM reflects value / defaultValue updates.
  $effect(() => {
    void defaultValue;
    const currentValue = serializedValue ?? inputEl?.value;
    if (currentValue !== undefined) {
      field.setFilled(currentValue !== '');
      if (!isControlled) {
        lastUncontrolledValue = currentValue;
      }
    }
  });

  // In Svelte 5 `{#if}` swaps, the incoming branch's `$effect.pre` runs before the outgoing
  // branch's `$effect.pre` cleanup, so re-reset the provider fallback id after teardown if id-less.
  $effect(() => {
    if (idProp === undefined) {
      labelable.resetControlId();
    }
  });

  // Sync dirty, errors, and validation when a controlled value changes.
  let prevSerializedValue = untrack(() => serializedValue);
  $effect.pre(() => {
    const current = serializedValue;
    if (current === prevSerializedValue) {
      return;
    }
    prevSerializedValue = current;
    if (current === undefined) {
      return;
    }

    form.clearErrors(name);
    field.setDirty(current !== (field.validityData.initialValue ?? ''));
    field.validation.change(current);
  });

  $effect.pre(() => {
    const el = inputEl;
    controlRefObj.current = el;
    field.validation.inputRef.current = el;
    return () => {
      if (field.validation.inputRef.current === el) {
        field.validation.inputRef.current = null;
      }
      if (controlRefObj.current === el) {
        controlRefObj.current = null;
      }
    };
  });

  function handleInput(event: BaseUIEvent<Event>): void {
    const target = event.currentTarget as HTMLInputElement;
    const inputValue = target.value;
    const details = createChangeEventDetails(REASONS.none, event);

    onValueChange?.(inputValue, details);

    if (isControlled) {
      if (details.isCanceled) {
        target.value = serializedValue ?? '';
        return;
      }
      // Support Svelte 5 `bind:value` when neither `onValueChange` nor a user input/change handler manages writes.
      if (!event.defaultPrevented && !onValueChange && !restProps.oninput && !restProps.onchange) {
        value = inputValue;
      }
      return;
    }

    if (details.isCanceled) {
      target.value = lastUncontrolledValue;
      return;
    }

    lastUncontrolledValue = inputValue;

    // `validation.change` reads `markedDirty`, so update dirty before validating.
    field.setDirty(inputValue !== (field.validityData.initialValue ?? ''));
    field.setFilled(inputValue !== '');

    if (!event.defaultPrevented) {
      form.clearErrors(name);
      field.validation.change(inputValue);
    }
  }

  function handleFocus(): void {
    setFieldFocused(true);
  }

  function handleBlur(event: BaseUIEvent<FocusEvent>): void {
    field.setTouched(true);
    setFieldFocused(false);

    if (field.validationMode === 'onBlur') {
      const inputValue = (event.currentTarget as HTMLInputElement).value;
      void field.validation.commit(inputValue);

      if (isControlled) {
        // Controlled blur handlers can normalize the value before this microtask runs.
        // A rewrite back to the initial value is a programmatic reset: the field looks
        // pristine, so committing it would only surface `valueMissing` noise.
        queueMicrotask(() => {
          const nextValue = field.validation.inputRef.current?.value;
          if (
            nextValue !== undefined &&
            nextValue !== inputValue &&
            nextValue !== (field.validityData.initialValue ?? '')
          ) {
            void field.validation.commit(nextValue);
          }
        });
      }
    }
  }

  function handleKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    const currentTarget = event.currentTarget as HTMLElement;
    if (currentTarget.tagName === 'INPUT' && event.key === 'Enter') {
      field.setTouched(true);
      const input = currentTarget as HTMLInputElement;
      const formEl = input.form;
      if (formEl && formEl === form.elementRef.current && !event.defaultPrevented) {
        const submitCount = form.submitCount;
        // Implicit submission runs after keydown. Fall back unless Form handles it first.
        enterValidationTimeout.start(0, () => {
          if (form.submitCount === submitCount) {
            void field.validation.commit(input.value);
          }
        });
      } else {
        void field.validation.commit(input.value);
      }
    }
  }

  const componentState = $derived<FieldControlState>({
    ...field.state,
    disabled,
  });

  const valueProps = $derived(
    isControlled
      ? { value }
      : defaultValue !== undefined
        ? isServer
          ? { value: defaultValue }
          : { defaultValue }
        : {},
  );

  const renderProps = $derived([
    {
      id: controlId(),
      name,
      disabled,
      'aria-labelledby': labelable.labelId,
      ...valueProps,
      oninput: handleInput,
      onfocus: handleFocus,
      onblur: handleBlur,
      onkeydown: handleKeyDown,
    },
    restProps,
    (props: Record<PropertyKey, any>) => field.validation.getValidationProps(disabled, props),
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={componentState}
  stateAttributesMapping={fieldValidityMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    const controlNode = node as HTMLInputElement | null;
    inputEl = controlNode;
    controlRefObj.current = controlNode;
    field.validation.inputRef.current = controlNode;
  }}
  props={renderProps}
/>
