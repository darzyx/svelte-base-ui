<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import type { BaseUIEvent } from '../../types/index.js';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { ACTIVE_COMPOSITE_ITEM, createCompositeItem } from '../../internals/composite/index.js';
  import {
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFieldItemContext } from '../../field/item/FieldItemContext.svelte.js';
  import {
    createAriaLabelledBy,
    createLabelableId,
    useLabelableContext,
  } from '../../internals/labelable-provider/index.js';
  import { useRadioGroupContext } from '../../radio-group/RadioGroupContext.svelte.js';
  import { serializeValue } from '../../internals/serializeValue.js';
  import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHiddenInput, visuallyHiddenInputPinned } from '../../utils/visuallyHidden.js';
  import { handleHiddenInputInvalid } from '../../internals/handleHiddenInputInvalid.js';
  import { resolveRenderedAriaLabel } from '../../internals/resolveRenderedAriaLabel.js';
  import { stateAttributesMapping } from '../utils/stateAttributesMapping.js';
  import { setRadioRootContext } from './RadioRootContext.svelte.js';
  import type { RadioRootProps, RadioRootState } from '../types.js';

  let {
    value,
    disabled: disabledProp = false,
    readOnly: readOnlyProp = false,
    required: requiredProp = false,
    nativeButton = false,
    id: idProp,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: RadioRootProps<Value> = $props();

  const generatedId = $props.id();
  const controlFallbackId = `${generatedId}-input`;
  const labelBaseId = `${generatedId}-lbl`;

  const groupContext = useRadioGroupContext();
  const fieldContext = useFieldRootContext();
  const fieldItemContext = useFieldItemContext();
  const labelableContext = useLabelableContext();

  const disabled = $derived(
    fieldContext.disabled ||
      fieldItemContext.disabled ||
      Boolean(groupContext?.disabled) ||
      disabledProp,
  );
  const readOnly = $derived(Boolean(groupContext?.readOnly) || readOnlyProp);
  const required = $derived(Boolean(groupContext?.required) || requiredProp);
  const form = $derived(groupContext?.form);
  const name = $derived(groupContext?.name);

  const checked = $derived(
    groupContext ? Object.is(groupContext.checkedValue, value) : (value as unknown) === '',
  );

  let radioEl = $state.raw<HTMLElement | null>(null);
  let hiddenInputEl = $state.raw<HTMLInputElement | null>(null);
  const radioControlRef: { current: HTMLElement | null } = { current: null };

  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => radioEl,
  );

  const inputId = createLabelableId({
    id: () => idProp,
    defaultId: controlFallbackId,
  });
  const hiddenInputId = $derived(nativeButton ? undefined : inputId());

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

  const compositeItem = createCompositeItem({ optional: true });

  const { getButtonProps, buttonAttachment } = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
    composite: () => false,
  });

  $effect.pre(() => {
    if (hiddenInputEl?.checked) {
      fieldContext.setFilled(true);
    }
  });

  $effect(() => {
    const isDisabled = disabled;
    const isChecked = checked;
    if (!hiddenInputEl || !groupContext) {
      return;
    }
    if (isDisabled && isChecked) {
      groupContext.registerInputRef(null);
      return;
    }
    groupContext.registerInputRef(hiddenInputEl);
  });

  // The group's tab stop is chosen on mount, so it has to follow later changes.
  $effect(() => {
    void checked;
    void disabled;
    groupContext?.syncTabStop(radioEl);
  });

  const componentState = $derived<RadioRootState>({
    ...fieldContext.state,
    required,
    disabled,
    readOnly,
    checked,
  });

  setRadioRootContext(() => componentState);

  function handleRootKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    if (event.key === 'Enter') {
      // Radio only activates with Space.
      event.preventDefault();
    }
  }

  function handleRootClick(event: BaseUIEvent<MouseEvent>): void {
    if (event.defaultPrevented || disabled || readOnly) {
      return;
    }
    event.preventDefault();
    if (!hiddenInputEl) {
      return;
    }
    dispatchClickWithModifiers(hiddenInputEl, event);
  }

  function handleRootFocus(event: BaseUIEvent<FocusEvent>): void {
    setFieldFocused(true);
    if (event.defaultPrevented || disabled || readOnly || !groupContext?.touched) {
      return;
    }
    hiddenInputEl?.click();
    groupContext.setTouched(false);
  }

  function handleRootBlur(): void {
    if (!groupContext) {
      setFieldFocused(false);
    }
  }

  let lastInputClickEvent: MouseEvent | null = null;

  function handleInputChange(event: Event & { currentTarget: HTMLInputElement }): void {
    const nativeEvent = lastInputClickEvent ?? event;
    lastInputClickEvent = null;

    if (event.defaultPrevented || nativeEvent.defaultPrevented) {
      event.currentTarget.checked = checked;
      return;
    }
    if (disabled || readOnly || value === undefined) {
      event.currentTarget.checked = checked;
      return;
    }

    const details = createChangeEventDetails(REASONS.none, nativeEvent);
    groupContext?.setCheckedValue(value, details);

    if (details.isCanceled) {
      event.currentTarget.checked = checked;
      return;
    }

    fieldContext.setTouched(true);

    if (event.currentTarget.checked !== checked) {
      event.currentTarget.checked = checked;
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
    radioEl?.focus();
  }

  const inputAttachment = (node: HTMLInputElement) => {
    untrack(() => {
      hiddenInputEl = node;
      inputRef = node;
    });

    const unregisterGroupRef = groupContext?.registerInputRef(node);
    const unregisterFieldInput = groupContext?.validation.registerInput(node, {
      controlRef: radioControlRef,
      value: undefined,
    });

    return () => {
      unregisterGroupRef?.();
      unregisterFieldInput?.();
      untrack(() => {
        hiddenInputEl = null;
        inputRef = null;
      });
    };
  };

  const hiddenInputStyle = $derived(
    serializeStyle(name ? visuallyHiddenInput : visuallyHiddenInputPinned),
  );

  const renderProps = $derived([
    groupContext ? compositeItem.getProps() : undefined,
    {
      role: 'radio',
      'aria-checked': checked,
      'aria-labelledby': getAriaLabelledBy(),
      [ACTIVE_COMPOSITE_ITEM]: checked ? '' : undefined,
      id: nativeButton ? inputId() : generatedId,
      // Only a fully disabled group leaves the tab order. A single disabled radio
      // keeps the composite tab index.
      ...(groupContext?.disabled ? { tabindex: -1 } : undefined),
      onkeydown: handleRootKeyDown,
      onclick: handleRootClick,
      onfocus: handleRootFocus,
      onblur: handleRootBlur,
    },
    restProps,
    getButtonProps,
    (props: Record<PropertyKey, any>) => labelableContext.getDescriptionProps(props),
    groupContext
      ? (props: Record<PropertyKey, any>) =>
          groupContext.validation.getValidationProps(disabled, props)
      : undefined,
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
    radioEl = node;
    radioControlRef.current = node;
  }}
  attachment={buttonAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>

<input
  {@attach inputAttachment}
  type="radio"
  {form}
  id={hiddenInputId}
  {name}
  tabindex={-1}
  style={hiddenInputStyle}
  aria-hidden="true"
  value={value !== undefined ? serializeValue(value) : undefined}
  {disabled}
  {checked}
  {required}
  readonly={readOnly}
  onchange={handleInputChange}
  onclick={handleInputClick}
  onfocus={handleInputFocus}
  oninvalid={handleHiddenInputInvalid}
/>
