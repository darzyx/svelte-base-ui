<script lang="ts">
  import { untrack } from 'svelte';
  import type { BaseUIChangeEventDetails, BaseUIComponentProps, BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createControllableState } from '../../internals/createControllableState.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import {
    createAriaLabelledBy,
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden, visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { stateAttributesMapping } from '../stateAttributesMapping.js';
  import { setSwitchRootContext, type SwitchRootState } from './SwitchRootContext.svelte.js';

  export type SwitchRootChangeEventReason = typeof REASONS.none;
  export type SwitchRootChangeEventDetails = BaseUIChangeEventDetails<SwitchRootChangeEventReason>;

  export interface SwitchRootProps
    extends Omit<BaseUIComponentProps<'span', SwitchRootState, HTMLElement>, 'onchange'> {
    id?: string | undefined;
    checked?: boolean | undefined;
    defaultChecked?: boolean | undefined;
    disabled?: boolean | undefined;
    inputRef?: HTMLInputElement | null | undefined;
    name?: string | undefined;
    form?: string | undefined;
    nativeButton?: boolean | undefined;
    onCheckedChange?:
      | ((checked: boolean, eventDetails: SwitchRootChangeEventDetails) => void)
      | undefined;
    readOnly?: boolean | undefined;
    required?: boolean | undefined;
    value?: string | undefined;
    uncheckedValue?: string | undefined;
  }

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
  const labelBaseId = `${generatedId}-lbl`;

  const formContext = useFormContext();
  const fieldContext = useFieldRootContext();
  const labelableContext = useLabelableContext();

  const disabled = $derived(fieldContext.disabled || disabledProp);
  const name = $derived(fieldContext.name ?? nameProp);

  const controlId = createLabelableId(() => idProp, generatedId);
  const hiddenInputId = $derived(nativeButton ? undefined : controlId());

  const checkedState = createControllableState<boolean>({
    prop: () => checked,
    onPropWrite: (next) => {
      checked = next;
    },
    defaultValue: () => Boolean(defaultChecked),
  });

  let switchEl = $state.raw<HTMLElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);

  // Sync Field filled/dirty/validation state
  $effect.pre(() => {
    fieldContext.setFilled(checkedState.current);
  });

  let prevChecked = untrack(() => checkedState.current);
  $effect(() => {
    const current = checkedState.current;
    if (current !== prevChecked) {
      prevChecked = current;
      formContext.clearErrors(name);
      fieldContext.setDirty(current !== fieldContext.validityData.initialValue);
      if (fieldContext.shouldValidateOnChange()) {
        fieldContext.validation.commit(current);
      }
    }
  });

  // Register control with Field
  $effect(() => {
    fieldContext.registerControl(switchEl, { getValue: () => checkedState.current });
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
    ariaLabel: () => restProps['aria-label'] as string | undefined,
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
    if (!disabled) {
      fieldContext.setFocused(true);
    }
  }

  function handleRootBlur(): void {
    if (!hiddenInputEl || disabled) {
      return;
    }
    fieldContext.setTouched(true);
    fieldContext.setFocused(false);
    if (fieldContext.validationMode === 'onBlur') {
      fieldContext.validation.commit(hiddenInputEl.checked);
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
      // Restore DOM checkbox to match canceled state
      event.currentTarget.checked = checkedState.current;
      return;
    }

    checkedState.set(nextChecked);
  }

  function handleInputClick(event: MouseEvent): void {
    // Prevent synthetic click from bubbling to ancestors that already received the root click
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
    hiddenInputEl = node;
    inputRef = node;
    fieldContext.validation.inputRef.current = node;
    return () => {
      hiddenInputEl = null;
      inputRef = null;
      if (fieldContext.validation.inputRef.current === node) {
        fieldContext.validation.inputRef.current = null;
      }
    };
  };

  const hiddenInputStyle = $derived(serializeStyle(name ? visuallyHiddenInput : visuallyHidden));

  const internalProps = $derived([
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
    (props: Record<PropertyKey, any>) => getButtonProps(props),
    (props: Record<PropertyKey, any>) => labelableContext.getDescriptionProps(props),
    (props: Record<PropertyKey, any>) => fieldContext.validation.getValidationProps(props),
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
  }}
  attachment={buttonAttachment}
  {internalProps}
  externalProps={restProps}
>
  {@render children?.()}
</Render>

{#if !checkedState.current && name && uncheckedValue !== undefined}
  <input type="hidden" {form} {name} value={uncheckedValue} {disabled} />
{/if}

<input
  {@attach inputAttachment}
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
/>
