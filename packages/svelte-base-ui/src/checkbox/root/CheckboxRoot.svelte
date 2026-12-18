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
  import { useFieldItemContext } from '../../field/item/FieldItemContext.svelte.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import {
    createAriaLabelledBy,
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { useCheckboxGroupContext } from '../../checkbox-group/CheckboxGroupContext.svelte.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { getDefaultFormSubmitter } from '../../utils/getDefaultFormSubmitter.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHiddenInput, visuallyHiddenInputPinned } from '../../utils/visuallyHidden.js';
  import { handleHiddenInputInvalid } from '../../internals/handleHiddenInputInvalid.js';
  import { resolveRenderedAriaLabel } from '../../internals/resolveRenderedAriaLabel.js';
  import { getCheckboxStateAttributesMapping } from '../utils/getCheckboxStateAttributesMapping.js';
  import { setCheckboxRootContext } from './CheckboxRootContext.svelte.js';
  import type { CheckboxRootProps, CheckboxRootState } from '../types.js';

  const PARENT_CHECKBOX = 'data-parent';

  let {
    checked = $bindable<boolean | undefined>(),
    defaultChecked = false,
    disabled: disabledProp = false,
    indeterminate = false,
    parent = false,
    readOnly = false,
    required = false,
    nativeButton = false,
    id: idProp,
    name: nameProp,
    form,
    value: valueProp,
    uncheckedValue,
    onCheckedChange,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    children,
    ...restProps
  }: CheckboxRootProps = $props();

  const generatedId = $props.id();
  const controlFallbackId = `${generatedId}-input`;
  const labelBaseId = `${generatedId}-lbl`;

  const formContext = useFormContext();
  const fieldContext = useFieldRootContext();
  const fieldItemContext = useFieldItemContext();
  const labelableContext = useLabelableContext();
  const groupContext = useCheckboxGroupContext();

  const parentContext = $derived(
    groupContext?.allValues === undefined ? undefined : groupContext.parent,
  );
  const isGroupedWithParent = $derived(parentContext !== undefined);

  const disabled = $derived(
    fieldContext.disabled ||
      fieldItemContext.disabled ||
      Boolean(groupContext?.disabled) ||
      disabledProp,
  );
  const name = $derived(fieldContext.name ?? nameProp);
  const value = $derived(valueProp ?? name);

  const ownsControlId = $derived(
    groupContext?.registerControlId !== labelableContext.registerControlId,
  );

  const controlId = createLabelableId({
    id: () => idProp || undefined,
    enabled: () => ownsControlId,
    defaultId: controlFallbackId,
  });

  const rootId = $derived(nativeButton ? controlId() : generatedId);
  const hiddenInputId = $derived(nativeButton ? undefined : controlId());

  const groupProps = $derived.by(() => {
    if (!parentContext) {
      return undefined;
    }
    if (parent) {
      return parentContext.getParentProps(indeterminate);
    }
    if (value !== undefined) {
      return parentContext.getChildProps(value);
    }
    return undefined;
  });

  const validation = $derived(groupContext?.validation ?? fieldContext.validation);

  const controlledChecked = $derived.by(() => {
    if (value !== undefined && groupContext !== undefined && !parent) {
      return groupContext.value.includes(value);
    }
    if (groupProps && 'checked' in groupProps) {
      return groupProps.checked;
    }
    return checked;
  });

  const checkedState = createControllableState<boolean>({
    prop: () => controlledChecked,
    onPropWrite: (next) => {
      if (!groupContext) {
        checked = next;
      }
    },
    defaultValue: () => Boolean(defaultChecked),
    name: 'Checkbox',
    state: 'checked',
  });

  const computedChecked = $derived(
    isGroupedWithParent && groupProps ? Boolean(groupProps.checked) : checkedState.current,
  );
  const computedIndeterminate = $derived(
    isGroupedWithParent && groupProps && 'indeterminate' in groupProps
      ? Boolean(groupProps.indeterminate) || indeterminate
      : indeterminate,
  );

  let checkboxEl = $state.raw<HTMLElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  const checkboxControlRef: { current: HTMLElement | null } = { current: null };

  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => checkboxEl,
  );

  createRegisterFieldControl({
    controlRef: checkboxControlRef,
    id: () => generatedId,
    value: () => checkedState.current,
    getFormValue: () => checkedState.current,
    enabled: () => !groupContext && !disabled,
    name: () => nameProp,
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

  // Keep DOM `indeterminate` property in sync (clicking natively resets `indeterminate`)
  $effect.pre(() => {
    void computedChecked;
    if (hiddenInputEl) {
      hiddenInputEl.indeterminate = computedIndeterminate;
    }
    if (!groupContext) {
      fieldContext.setFilled(checkedState.current);
    }
  });

  let prevChecked = untrack(() => checkedState.current);
  $effect.pre(() => {
    const current = checkedState.current;
    if (current !== prevChecked) {
      prevChecked = current;
      if (!groupContext) {
        formContext.clearErrors(name);
        fieldContext.setDirty(current !== fieldContext.validityData.initialValue);
        validation.change(current);
      }
    }
  });

  // Report disabled state to parent checkbox controller
  $effect(() => {
    if (!parentContext || value === undefined) {
      return undefined;
    }
    const disabledStates = parentContext.disabledStates;
    const currentValue = value;
    disabledStates.set(currentValue, disabled);
    return () => {
      disabledStates.delete(currentValue);
    };
  });

  // Report rendered id for parent checkbox's `aria-controls`
  $effect(() => {
    const renderedId = checkboxEl?.id || rootId;
    if (!parentContext || parent || value === undefined || !renderedId) {
      return undefined;
    }
    return parentContext.registerChildId(value, renderedId);
  });

  const componentState = $derived<CheckboxRootState>({
    ...fieldContext.state,
    checked: computedChecked,
    disabled,
    readOnly,
    required,
    indeterminate: computedIndeterminate,
  });

  setCheckboxRootContext(() => componentState);

  const stateAttributesMapping = $derived(getCheckboxStateAttributesMapping(componentState));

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
      void validation.commit(groupContext ? groupContext.value : hiddenInputEl.checked);
    }
  }

  function handleRootKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    if (event.key !== 'Enter') {
      return;
    }

    // Enter should not activate/toggle the checkbox; submit the owning form unless prevented.
    event.preventBaseUIHandler();
    if (event.defaultPrevented) {
      return;
    }

    const formToSubmit = hiddenInputEl?.form ?? null;
    const currentTarget = event.currentTarget as Element;
    const originalPreventDefault = event.preventDefault;
    let preventDefaultCalledAfterPropagation = false;

    // Cancel the native button Enter activation without exposing `defaultPrevented = true`
    // to ancestor handlers, so ancestors can still observe `false` and opt out via `preventDefault()`.
    originalPreventDefault.call(event);

    Object.defineProperty(event, 'defaultPrevented', {
      configurable: true,
      get: () => preventDefaultCalledAfterPropagation,
    });
    event.preventDefault = () => {
      preventDefaultCalledAfterPropagation = true;
      originalPreventDefault.call(event);
    };

    ownerWindow(currentTarget).queueMicrotask(() => {
      delete (event as unknown as Record<string, unknown>).defaultPrevented;
      event.preventDefault = originalPreventDefault;
      if (!preventDefaultCalledAfterPropagation) {
        getDefaultFormSubmitter(formToSubmit)?.click();
      }
    });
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
      event.currentTarget.checked = computedChecked;
      return;
    }

    if (readOnly) {
      event.preventDefault();
      event.currentTarget.checked = computedChecked;
      return;
    }

    const nextChecked = event.currentTarget.checked;
    const details = createChangeEventDetails(REASONS.none, nativeEvent);

    onCheckedChange?.(nextChecked, details);

    if (details.isCanceled) {
      event.currentTarget.checked = computedChecked;
      return;
    }

    groupProps?.onCheckedChange?.(nextChecked, details);

    if (details.isCanceled) {
      event.currentTarget.checked = computedChecked;
      return;
    }

    checkedState.set(nextChecked);

    if (value !== undefined && groupContext !== undefined && !parent && !isGroupedWithParent) {
      const nextGroupValue = nextChecked
        ? groupContext.value.includes(value)
          ? groupContext.value
          : [...groupContext.value, value]
        : groupContext.value.filter((item) => item !== value);
      groupContext.setValue(nextGroupValue, details);
    }

    if (event.currentTarget.checked !== computedChecked) {
      event.currentTarget.checked = computedChecked;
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
    checkboxEl?.focus();
  }

  const inputAttachment = (node: HTMLInputElement) => {
    untrack(() => {
      hiddenInputEl = node;
      inputRef = node;
      node.indeterminate = computedIndeterminate;
      if (!groupContext && !parent) {
        validation.inputRef.current = node;
      }
    });

    $effect(() => {
      if (parent) {
        return undefined;
      }
      const regValue = groupContext ? value : undefined;
      return validation.registerInput(node, {
        controlRef: checkboxControlRef,
        value: regValue,
      });
    });

    return () => {
      untrack(() => {
        hiddenInputEl = null;
        inputRef = null;
        if (validation.inputRef.current === node) {
          validation.inputRef.current = null;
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
      (props: Record<PropertyKey, any>) => validation.getValidationProps(disabled, props),
    ]),
  );

  const otherGroupProps = $derived(
    groupProps && 'aria-controls' in groupProps
      ? { 'aria-controls': groupProps['aria-controls'] }
      : undefined,
  );

  const renderProps = $derived([
    {
      id: rootId,
      role: 'checkbox',
      'aria-checked': computedIndeterminate ? 'mixed' : computedChecked,
      'aria-readonly': readOnly || undefined,
      'aria-required': required || undefined,
      'aria-labelledby': getAriaLabelledBy(),
      [PARENT_CHECKBOX]: parent ? '' : undefined,
      onfocus: handleRootFocus,
      onblur: handleRootBlur,
      onkeydown: handleRootKeyDown,
      onclick: handleRootClick,
    },
    restProps,
    otherGroupProps,
    getButtonProps,
    (props: Record<PropertyKey, any>) => labelableContext.getDescriptionProps(props),
    (props: Record<PropertyKey, any>) => validation.getValidationProps(disabled, props),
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
    checkboxEl = node;
    checkboxControlRef.current = node;
  }}
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>

{#if !computedChecked && !groupContext && name && !parent && uncheckedValue !== undefined}
  <input type="hidden" {form} {name} value={uncheckedValue} {disabled} />
{/if}

<input
  {@attach inputAttachment}
  {...hiddenInputValidationProps}
  checked={computedChecked}
  {disabled}
  {form}
  id={hiddenInputId}
  name={parent ? undefined : name}
  {required}
  style={hiddenInputStyle}
  tabindex={-1}
  type="checkbox"
  aria-hidden="true"
  value={valueProp !== undefined
    ? (groupContext ? computedChecked && valueProp : valueProp) || ''
    : undefined}
  onchange={handleInputChange}
  onclick={handleInputClick}
  onfocus={handleInputFocus}
  oninvalid={handleHiddenInputInvalid}
/>
