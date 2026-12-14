<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createButton } from '../../internals/use-button/createButton.svelte.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains, getTarget, stopEvent } from '../../floating/index.js';
  import {
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { createLabelableId, useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
  import { Timeout } from '../../utils/timeout.svelte.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import { getPopupSide } from '../utils/parts.js';
  import type { ComboboxTriggerProps, ComboboxTriggerState } from '../types.js';

  const triggerStateAttributesMapping: StateAttributesMapping<ComboboxTriggerState> = {
    ...fieldValidityMapping,
    ...pressableTriggerOpenStateMapping,
    popupSide: (value) => (value ? { 'data-popup-side': value } : null),
    listEmpty: (value) => (value ? { 'data-list-empty': '' } : null),
    readOnly: (value) => (value ? { 'data-readonly': '' } : null),
    placeholder: (value) => (value ? { 'data-placeholder': '' } : null),
  };

  let {
    id: idProp,
    disabled: disabledProp = false,
    nativeButton = true,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: ComboboxTriggerProps = $props();

  const store = useComboboxRootContext();
  const fieldCtx = useFieldRootContext();
  const labelableCtx = useLabelableContext();
  let triggerEl = $state.raw<HTMLElement | null>(null);
  const disabled = $derived(disabledProp || store.disabled);
  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => triggerEl,
  );
  const inputInsidePopup = $derived(store.inputInsidePopup);
  createLabelableId({
    id: () => (inputInsidePopup ? idProp : undefined),
    enabled: () => inputInsidePopup,
    defaultId: store.inputId,
  });
  const resolvedId = $derived(inputInsidePopup ? (idProp ?? store.rootId) : idProp);
  const labelledBy = $derived(
    [labelableCtx.labelId, store.labelId].filter(Boolean).join(' ') || undefined,
  );

  const button = createButton({
    disabled: () => disabled,
    native: () => nativeButton,
  });

  let lastPointerType = '';
  let openedOnMouseDown = false;
  let typeaheadBuffer = '';
  const typeaheadTimeout = new Timeout();

  function isMouseWithinBounds(event: MouseEvent, element: HTMLElement): boolean {
    const rect = element.getBoundingClientRect();
    const tolerance = 5;
    return (
      event.clientX >= rect.left - tolerance &&
      event.clientX <= rect.right + tolerance &&
      event.clientY >= rect.top - tolerance &&
      event.clientY <= rect.bottom + tolerance
    );
  }

  function onpointerdown(event: PointerEvent): void {
    lastPointerType = event.pointerType;
  }

  function onpointerenter(event: PointerEvent): void {
    lastPointerType = event.pointerType;
  }

  function onfocus(): void {
    setFieldFocused(true);
    if (!disabled && inputInsidePopup) {
      store.forceMount();
    }
  }

  function onblur(event: FocusEvent): void {
    if (contains(store.positionerElement, event.relatedTarget as Element | null)) {
      return;
    }
    fieldCtx.setTouched(true);
    setFieldFocused(false);
    if (fieldCtx.validationMode === 'onBlur') {
      const valueToValidate = store.freeSolo ? store.inputValue : store.value;
      fieldCtx.validation.commit(valueToValidate);
    }
  }

  function onmousedown(event: MouseEvent): void {
    if (disabled || event.button !== 0) return;

    if (inputInsidePopup) {
      store.forceMount();
    }

    const pointerType = lastPointerType || 'mouse';
    const isTouch = pointerType === 'touch';

    if (!isTouch) {
      if (!inputInsidePopup) {
        store.inputElement?.focus();
        event.preventDefault();
      }
    }

    if (store.open) {
      openedOnMouseDown = false;
      return;
    }

    openedOnMouseDown = true;
    store.dragSelectFromTrigger = !isTouch;
    store.setOpenMethod(isTouch ? 'touch' : pointerType === 'pen' ? 'pen' : 'mouse');
    store.setOpen(
      true,
      createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget as HTMLElement),
    );

    const doc = (event.currentTarget as HTMLElement).ownerDocument;

    function handleMouseUp(mouseEvent: MouseEvent): void {
      store.dragSelectFromTrigger = false;
      const currentTrigger = store.triggerElement;
      if (!currentTrigger) {
        return;
      }

      const mouseUpTarget = getTarget(mouseEvent) as Element | null;
      if (
        contains(currentTrigger, mouseUpTarget) ||
        contains(store.positionerElement, mouseUpTarget) ||
        contains(store.popupElement, mouseUpTarget)
      ) {
        return;
      }

      if (isMouseWithinBounds(mouseEvent, currentTrigger)) {
        return;
      }

      store.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
    }

    if (inputInsidePopup) {
      doc.addEventListener('mouseup', handleMouseUp, { once: true });
    }
  }

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    if (openedOnMouseDown) {
      openedOnMouseDown = false;
      lastPointerType = '';
      return;
    }
    const isTouch = lastPointerType === 'touch';
    lastPointerType = '';
    const nextOpen = !store.open;
    if (nextOpen) {
      store.setOpenMethod(
        event.detail === 0 ? 'keyboard' : isTouch ? 'touch' : 'mouse',
      );
    }
    store.setOpen(
      nextOpen,
      createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget as HTMLElement),
    );
    if (nextOpen && !isTouch && !inputInsidePopup) {
      store.inputElement?.focus();
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === 'TEXTAREA') {
        return;
      }
      stopEvent(event);
      store.setOpenMethod('keyboard');
      store.setOpen(
        true,
        createChangeEventDetails(REASONS.listNavigation, event, event.currentTarget as HTMLElement),
      );
      if (!inputInsidePopup) {
        store.inputElement?.focus();
      }
      return;
    }

    // Closed trigger typeahead when input is inside the popup (Select-like combobox)
    if (
      !store.open &&
      inputInsidePopup &&
      !store.readOnly &&
      !store.multiple &&
      !store.freeSolo &&
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      if (event.key === ' ' && typeaheadBuffer === '') {
        return;
      }
      event.preventDefault();
      const entries = store.getTypeaheadEntries();
      if (entries.length === 0) {
        return;
      }

      const prevBuffer = typeaheadBuffer;
      const nextBuffer = prevBuffer + event.key;
      typeaheadBuffer = nextBuffer;
      typeaheadTimeout.start(500, () => {
        typeaheadBuffer = '';
      });

      const currentIdx = entries.findIndex((e) => store.isSelected(e.value));
      const lowerQuery = nextBuffer.toLowerCase();
      const allSameChar =
        nextBuffer.length > 1 &&
        nextBuffer.split('').every((ch) => ch.toLowerCase() === nextBuffer[0]!.toLowerCase());
      const searchStr = allSameChar ? nextBuffer[0]!.toLowerCase() : lowerQuery;
      const startIndex =
        allSameChar || nextBuffer.length === 1
          ? (currentIdx + 1) % entries.length
          : Math.max(0, currentIdx);

      for (let offset = 0; offset < entries.length; offset += 1) {
        const idx = (startIndex + offset) % entries.length;
        const entry = entries[idx]!;
        if (entry.value !== undefined && entry.label.toLowerCase().startsWith(searchStr)) {
          store.selectByTypeahead(entry.value, event);
          return;
        }
      }
    }
  }

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      triggerEl = node;
      store.setTriggerElement(node);
    });
    const cleanupButton = button.buttonAttachment(node);
    return () => {
      typeaheadTimeout.clear();
      cleanupButton?.();
      untrack(() => {
        if (triggerEl === node) {
          triggerEl = null;
        }
        if (store.triggerElement === node) {
          store.setTriggerElement(null);
        }
      });
    };
  };

  const componentState = $derived<ComboboxTriggerState>({
    ...fieldCtx.state,
    open: store.open,
    disabled,
    readOnly: store.readOnly,
    popupSide: getPopupSide(store),
    listEmpty: store.isListEmpty,
    placeholder: store.freeSolo ? false : !store.hasSelectedValue,
  });

  const ariaControls = $derived(
    store.mounted
      ? inputInsidePopup
        ? (store.popupElement?.id || store.popupId)
        : store.floatingId
      : undefined,
  );

  const renderProps = $derived([
    {
      id: resolvedId,
      type: nativeButton ? 'button' : undefined,
      role: inputInsidePopup ? 'combobox' : undefined,
      tabindex: inputInsidePopup ? 0 : -1,
      'aria-haspopup': (inputInsidePopup ? 'dialog' : 'listbox') as 'dialog' | 'listbox',
      'aria-expanded': store.open ? 'true' : 'false',
      'aria-controls': ariaControls,
      'aria-required': inputInsidePopup && store.required ? 'true' : undefined,
      'aria-readonly': inputInsidePopup && store.readOnly ? 'true' : undefined,
      'aria-labelledby': inputInsidePopup ? labelledBy : undefined,
      onpointerdown,
      onpointerenter,
      onfocus,
      onblur,
      onmousedown,
      onclick,
      onkeydown,
    },
    restProps,
    (props: Record<string, any>) => fieldCtx.validation.getValidationProps(disabled, props),
    button.getButtonProps,
  ]);
</script>

<Render
  defaultTagName="button"
  {render}
  state={componentState}
  stateAttributesMapping={triggerStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={triggerAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
