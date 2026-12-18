<script lang="ts" generics="Value = any">
  import { untrack } from 'svelte';
  import { Render } from '../use-render/index.js';
  import { createControllableState } from '../internals/createControllableState.svelte.js';
  import {
    ACTIVE_COMPOSITE_ITEM,
    createCompositeRoot,
    isElementVisible,
    SHIFT,
  } from '../internals/composite/index.js';
  import { isElementDisabled } from '../utils/isElementDisabled.js';
  import { ownerDocument } from '../utils/owner.js';
  import {
    createRegisterFieldControl,
    isEligibleInput,
    useFieldRootContext,
  } from '../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../internals/field-constants/index.js';
  import { useFieldsetRootContext } from '../fieldset/root/FieldsetRootContext.svelte.js';
  import { useFormContext } from '../internals/form-context/index.js';
  import { useLabelableContext } from '../internals/labelable-provider/index.js';
  import { activeElement, contains } from '../utils/shadowDom.js';
  import { setRadioGroupContext } from './RadioGroupContext.svelte.js';
  import type { RadioGroupChangeEventDetails, RadioGroupProps, RadioGroupState } from './types.js';

  const MODIFIER_KEYS = [SHIFT] as const;

  let {
    disabled: disabledProp = false,
    readOnly = false,
    required = false,
    onValueChange,
    value = $bindable<Value | undefined>(),
    defaultValue,
    form,
    name: nameProp,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLDivElement | null | undefined>(),
    children,
    ...restProps
  }: RadioGroupProps<Value> = $props();

  const generatedId = $props.id();
  const field = useFieldRootContext();
  const labelable = useLabelableContext();
  const formContext = useFormContext();
  const fieldsetContext = useFieldsetRootContext(true);

  const disabled = $derived(field.disabled || Boolean(disabledProp));
  const name = $derived(field.name ?? nameProp);

  const valueState = createControllableState<Value | undefined>({
    prop: () => value,
    onPropWrite: (next) => {
      value = next;
    },
    defaultValue: () => defaultValue,
    name: 'RadioGroup',
    state: 'value',
  });

  let touched = $state(false);
  let rootEl = $state.raw<HTMLDivElement | null>(null);
  let groupInputEl: HTMLInputElement | null = null;
  let firstEnabledInputEl: HTMLInputElement | null = null;

  function setForwardedInput(hiddenInput: HTMLInputElement | null): void {
    if (groupInputEl === hiddenInput) {
      return;
    }
    groupInputEl = hiddenInput;
    untrack(() => {
      inputRef = hiddenInput;
    });
  }

  function registerInputRef(input: HTMLInputElement | null): (() => void) | void {
    if (!input) {
      return undefined;
    }

    if (!input.disabled) {
      if (!firstEnabledInputEl) {
        firstEnabledInputEl = input;
      }
      if (input.checked || groupInputEl == null || groupInputEl.disabled) {
        setForwardedInput(input);
      }
    }

    return () => {
      if (firstEnabledInputEl === input) {
        firstEnabledInputEl = null;
      }
      if (groupInputEl === input) {
        setForwardedInput(null);
      }
    };
  }

  function setCheckedValue(nextVal: Value, eventDetails: RadioGroupChangeEventDetails): void {
    onValueChange?.(nextVal, eventDetails);
    if (eventDetails.isCanceled) {
      return;
    }
    valueState.set(nextVal);
  }

  const controlRef = {
    get current() {
      return field.validation.getInputControl();
    },
  };

  function getFormValue(): Value | null {
    const formElement = formContext.elementRef.current;
    if (!formElement) {
      return valueState.current ?? null;
    }
    for (const input of field.validation.registeredInputs.keys()) {
      if (input.checked && isEligibleInput(input, formElement)) {
        return valueState.current ?? null;
      }
    }
    return null;
  }

  createRegisterFieldControl({
    controlRef,
    id: () => idProp ?? generatedId,
    value: () => valueState.current ?? null,
    getFormValue,
    enabled: () => !disabled,
    name: () => nameProp,
  });

  let prevValue = untrack(() => valueState.current);
  $effect.pre(() => {
    const current = valueState.current;
    if (current !== prevValue) {
      prevValue = current;
      formContext.clearErrors(name);
      field.setDirty(current !== field.validityData.initialValue);
      field.setFilled(current != null);
      field.validation.change(current);

      if (current == null && firstEnabledInputEl && !firstEnabledInputEl.disabled) {
        setForwardedInput(firstEnabledInputEl);
      }
    }
  });

  const composite = createCompositeRoot({
    enableHomeAndEndKeys: () => false,
    modifierKeys: () => MODIFIER_KEYS,
    getRootElement: () => rootEl,
  });

  function isRadioElementDisabled(
    element: HTMLElement | null,
    ignoreAncestorVisibility = false,
  ): boolean {
    if (!element) {
      return false;
    }
    if (
      (typeof element.matches === 'function' && element.matches(':disabled')) ||
      isElementDisabled(element)
    ) {
      return true;
    }
    return ignoreAncestorVisibility ? Boolean(element.hidden) : !isElementVisible(element);
  }

  function getFallbackIndex(
    elements: ReadonlyArray<HTMLElement>,
    defaultIndex: number,
    ignoreAncestorVisibility = false,
  ): number {
    let fallbackIndex = -1;
    for (let index = 0; index < elements.length; index += 1) {
      const element = elements[index];
      if (!element || isRadioElementDisabled(element, ignoreAncestorVisibility)) {
        continue;
      }
      if (element.hasAttribute(ACTIVE_COMPOSITE_ITEM)) {
        return index;
      }
      if (fallbackIndex === -1) {
        fallbackIndex = index;
      }
    }
    return fallbackIndex === -1 ? defaultIndex : fallbackIndex;
  }

  function syncTabStop(triggerEl?: HTMLElement | null): void {
    untrack(() => {
      if (triggerEl) {
        composite.context.getIndex(triggerEl);
      } else if (rootEl) {
        composite.context.getIndex(rootEl);
      }

      const elements = composite.context.elements;
      if (elements.length === 0) {
        return;
      }

      const focusedElement = activeElement(ownerDocument(rootEl ?? elements[0] ?? null));
      const activeItem =
        elements.find((el) => el === focusedElement) ??
        elements.find((el) => el.hasAttribute(ACTIVE_COMPOSITE_ITEM)) ??
        null;
      const activeIndex = activeItem ? elements.indexOf(activeItem) : -1;

      let nextIndex = activeIndex;
      const currentHighlighted = composite.context.highlightedIndex;
      const indexToCheck = activeIndex === -1 ? currentHighlighted : activeIndex;

      // A disabled item should not hold the single roving tab stop: move it to an enabled item.
      // If every item is disabled, keep it where it is. A focused item keeps the tab stop either way.
      if (
        (!activeItem || activeItem !== focusedElement) &&
        isRadioElementDisabled(elements[indexToCheck] ?? null)
      ) {
        nextIndex = getFallbackIndex(elements, -1);
        if (nextIndex === -1) {
          nextIndex = isElementVisible(rootEl)
            ? activeIndex
            : getFallbackIndex(elements, activeIndex, true);
        }
      }

      if (nextIndex !== -1 && nextIndex !== currentHighlighted) {
        composite.context.onHighlightedIndexChange(nextIndex);
      }
    });
  }

  $effect(() => {
    void composite.context.elements;
    syncTabStop();
  });

  setRadioGroupContext<Value>({
    get checkedValue() {
      return valueState.current;
    },
    get disabled() {
      return disabled;
    },
    get form() {
      return form;
    },
    get validation() {
      return field.validation;
    },
    get name() {
      return name;
    },
    get readOnly() {
      return readOnly;
    },
    registerInputRef,
    syncTabStop,
    get required() {
      return required;
    },
    setCheckedValue,
    setTouched(v) {
      touched = v;
    },
    get touched() {
      return touched;
    },
  });

  const ariaLabelledby = $derived(labelable.labelId ?? fieldsetContext?.legendId);

  const componentState = $derived<RadioGroupState>({
    ...field.state,
    disabled,
    required,
    readOnly,
  });

  function handleBlur(event: FocusEvent): void {
    if (!contains(event.currentTarget as Element, event.relatedTarget as Element | null)) {
      touched = false;
      field.setTouched(true);
      field.setFocused(false);
      if (field.validationMode === 'onBlur') {
        void field.validation.commit(valueState.current);
      }
    }
  }

  function handleKeyDownCapture(event: KeyboardEvent): void {
    if (event.key.startsWith('Arrow') && !event.metaKey && !event.ctrlKey && !event.altKey) {
      touched = true;
    }
  }

  const renderProps = $derived([
    composite.props,
    {
      id: idProp,
      role: 'radiogroup',
      'aria-required': required || undefined,
      'aria-disabled': disabled || undefined,
      'aria-readonly': readOnly || undefined,
      'aria-labelledby': ariaLabelledby,
      onblur: (event: FocusEvent) => {
        if (event.target === event.currentTarget) {
          handleBlur(event);
        }
      },
      onfocusout: (event: FocusEvent) => {
        if (event.target !== event.currentTarget) {
          handleBlur(event);
        }
      },
      onkeydowncapture: handleKeyDownCapture,
    },
    restProps,
    (props: Record<PropertyKey, any>) => field.validation.getValidationProps(disabled, props),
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
  onRef={(node) => {
    rootEl = node;
  }}
  props={renderProps}
>
  {@render children?.()}
</Render>
