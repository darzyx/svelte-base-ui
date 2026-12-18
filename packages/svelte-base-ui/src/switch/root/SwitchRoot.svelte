<script lang="ts">
  import { untrack } from 'svelte';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { mergePropsN } from '../../merge-props/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createRegisterFieldControl,
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import {
    createAriaLabelledBy,
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHiddenInput, visuallyHiddenInputPinned } from '../../utils/visuallyHidden.js';
  import { handleHiddenInputInvalid } from '../../internals/handleHiddenInputInvalid.js';
  import { resolveRenderedAriaLabel } from '../../internals/resolveRenderedAriaLabel.js';
  import { stateAttributesMapping } from '../stateAttributesMapping.js';
  import { setSwitchRootContext } from './SwitchRootContext.svelte.js';
  import type { SwitchRootProps, SwitchRootState } from '../types.js';

  let {
    checked = $bindable<boolean | undefined>(),
    defaultChecked = false,
    disabled: disabledProp = false,
    readOnly = false,
    required = false,
    nativeButton = false,
    id: idProp,
    name: nameProp,
    form,
    value,
    uncheckedValue,
    onCheckedChange,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    children,
    ...restProps
  }: SwitchRootProps = $props();

  const generatedId = $props.id();
  const controlFallbackId = `${generatedId}-input`;
  const labelBaseId = `${generatedId}-lbl`;

  const formContext = useFormContext();
  const fieldContext = useFieldRootContext();
  const labelableContext = useLabelableContext();

  const disabled = $derived(fieldContext.disabled || disabledProp);
  const name = $derived(fieldContext.name ?? nameProp);

  const controlId = createLabelableId({
    id: () => idProp,
    defaultId: controlFallbackId,
  });
  const hiddenInputId = $derived(nativeButton ? undefined : controlId());

  const checkedState = createControllableState<boolean>({
    prop: () => checked,
    onPropWrite: (next) => {
      checked = next;
    },
    defaultValue: () => Boolean(defaultChecked),
    name: 'Switch',
    state: 'checked',
  });

  let switchEl = $state.raw<HTMLElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  const switchControlRef: { current: HTMLElement | null } = { current: null };

  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => switchEl,
  );

  createRegisterFieldControl({
    controlRef: switchControlRef,
    id: () => generatedId,
    value: () => checkedState.current,
    getFormValue: () => checkedState.current,
    enabled: () => !disabled,
    name: () => nameProp,
  });

  // Sync Field filled/dirty/validation state
  $effect.pre(() => {
    fieldContext.setFilled(checkedState.current);
  });

  let prevChecked = untrack(() => checkedState.current);
  $effect.pre(() => {
    const current = checkedState.current;
    if (current !== prevChecked) {
      prevChecked = current;
      formContext.clearErrors(name);
      fieldContext.setDirty(current !== fieldContext.validityData.initialValue);
      fieldContext.validation.change(current);
    }
  });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  const getAriaLabelledBy = createAriaLabelledBy({
    explicitAriaLabelledBy: () => restProps['aria-labelledby'] as string | undefined,
    labelId: () => labelableContext.labelId,
    getLabelSource: () => hiddenInputEl,
    enableFallback: () => !nativeButton,
    labelSourceId: () => hiddenInputId,
    ariaLabel: () =>
      resolveRenderedAriaLabel({
        'aria-label': restProps['aria-label'] as string | undefined,
        render,
      }),
    baseId: labelBaseId,
  });

  const componentState = $derived<SwitchRootState>({
    ...fieldContext.state,
    checked: checkedState.current,
    disabled,
    readOnly,
    required,
  });

  setSwitchRootContext(() => componentState);

  function handleRootFocus(): void {
    setFieldFocused(true);
  }

  function handleRootBlur(): void {
    if (!hiddenInputEl) {
      return;
    }
    fieldContext.setTouched(true);
    setFieldFocused(false);
    if (fieldContext.validationMode === 'onBlur') {
      void fieldContext.validation.commit(hiddenInputEl.checked);
    }
  }

  function handleRootClick(event: BaseUIEvent<MouseEvent>): void {
    if (readOnly || disabled) {
      return;
    }
    event.preventDefault();
    if (!hiddenInputEl) {
      return;
    }
    dispatchClickWithModifiers(hiddenInputEl, event);
  }

  let lastInputClickEvent: MouseEvent | null = null;

  function handleInputChange(event: Event & { currentTarget: HTMLInputElement }): void {
    const nativeEvent = lastInputClickEvent ?? event;
    lastInputClickEvent = null;

    if (event.defaultPrevented || nativeEvent.defaultPrevented) {
      event.currentTarget.checked = checkedState.current;
      return;
    }
    if (readOnly) {
      event.preventDefault();
      event.currentTarget.checked = checkedState.current;
      return;
    }

    const nextChecked = event.currentTarget.checked;
    const eventDetails = createChangeEventDetails(REASONS.none, nativeEvent);

    onCheckedChange?.(nextChecked, eventDetails);

    if (eventDetails.isCanceled) {
      event.currentTarget.checked = checkedState.current;
      return;
    }

    checkedState.set(nextChecked);
    if (event.currentTarget.checked !== checkedState.current) {
      event.currentTarget.checked = checkedState.current;
    }
  }

  function handleInputClick(event: MouseEvent): void {
    event.stopPropagation();
    lastInputClickEvent = event;
    queueMicrotask(() => {
      if (lastInputClickEvent === event) {
        lastInputClickEvent = null;
      }
    });
  }

  function handleInputFocus(): void {
    switchEl?.focus();
  }

  const inputAttachment = (node: HTMLInputElement) => {
    untrack(() => {
      hiddenInputEl = node;
      inputRef = node;
      fieldContext.validation.inputRef.current = node;
    });
    return () => {
      untrack(() => {
        hiddenInputEl = null;
        inputRef = null;
        if (fieldContext.validation.inputRef.current === node) {
          fieldContext.validation.inputRef.current = null;
        }
      });
    };
  };

  const hiddenInputStyle = $derived(
    serializeStyle(name ? visuallyHiddenInput : visuallyHiddenInputPinned),
  );

  const hiddenInputValidationProps = $derived(
    mergePropsN([
      (props: Record<PropertyKey, any>) => labelableContext.getDescriptionProps(props),
      (props: Record<PropertyKey, any>) =>
        fieldContext.validation.getValidationProps(disabled, props),
    ]),
  );

  const renderProps = $derived([
    {
      id: nativeButton ? controlId() : generatedId,
      role: 'switch',
      'aria-checked': checkedState.current,
      'aria-readonly': readOnly || undefined,
      'aria-required': required || undefined,
      'aria-labelledby': getAriaLabelledBy(),
      onfocus: handleRootFocus,
      onblur: handleRootBlur,
      onclick: handleRootClick,
    },
    restProps,
    getButtonProps,
    (props: Record<PropertyKey, any>) => labelableContext.getDescriptionProps(props),
    (props: Record<PropertyKey, any>) =>
      fieldContext.validation.getValidationProps(disabled, props),
  ]);
</script>

<Render
  defaultTagName="span"
  {render}
  state={componentState}
  {stateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  onRef={(node) => {
    switchEl = node;
    switchControlRef.current = node;
  }}
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>

{#if !checkedState.current && name && uncheckedValue !== undefined}
  <input type="hidden" {form} {name} value={uncheckedValue} {disabled} />
{/if}

<input
  {@attach inputAttachment}
  {...hiddenInputValidationProps}
  checked={checkedState.current}
  {disabled}
  {form}
  id={hiddenInputId}
  {name}
  {required}
  style={hiddenInputStyle}
  tabindex={-1}
  type="checkbox"
  aria-hidden="true"
  value={value !== undefined ? value : undefined}
  onchange={handleInputChange}
  onclick={handleInputClick}
  onfocus={handleInputFocus}
  oninvalid={handleHiddenInputInvalid}
/>
