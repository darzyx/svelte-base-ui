<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import {
    createSetFieldFocused,
    DEFAULT_FIELD_ROOT_CONTEXT,
    setFieldRootContext,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { fieldValidityMapping } from '../../internals/field-constants/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { stopEvent } from '../../floating/index.js';
  import { platform } from '../../utils/platform/index.js';
  import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
  import {
    useComboboxChipsContext,
    useComboboxPositionerContext,
    useComboboxRootContext,
  } from '../ComboboxContext.svelte.js';
  import ComboboxInternalDismissButton from '../utils/ComboboxInternalDismissButton.svelte';
  import { getChipNavigationKeys, getPopupSide } from '../utils/parts.js';
  import type { ComboboxInputProps, ComboboxInputState } from '../types.js';

  const inputStateAttributesMapping: StateAttributesMapping<ComboboxInputState> = {
    ...fieldValidityMapping,
    popupSide: (value) => (value ? { 'data-popup-side': value } : null),
    listEmpty: (value) => (value ? { 'data-list-empty': '' } : null),
  };

  let {
    id: idProp,
    disabled: disabledProp = false,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: ComboboxInputProps = $props();

  const store = useComboboxRootContext();
  const positionerCtx = useComboboxPositionerContext(true);
  const chipsCtx = useComboboxChipsContext(true);
  const outerFieldCtx = useFieldRootContext();
  const labelableCtx = useLabelableContext();
  const direction = useDirection();

  const isInsidePositioner = positionerCtx !== null;
  if (isInsidePositioner) {
    setFieldRootContext(DEFAULT_FIELD_ROOT_CONTEXT);
  }
  const fieldCtx = isInsidePositioner ? DEFAULT_FIELD_ROOT_CONTEXT : outerFieldCtx;
  const isInsidePopup = $derived(isInsidePositioner || store.inline);
  const focusManagerModal = $derived(!isInsidePopup || store.modal);
  store.setInputInsidePopup(isInsidePositioner || store.inline);

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const disabled = $derived(disabledProp || store.disabled);
  const setFieldFocused = createSetFieldFocused(
    () => disabled,
    () => (isInsidePositioner ? null : inputEl),
  );

  $effect(() => {
    store.setInputInsidePopup(isInsidePopup);
    return () => {
      if (!isInsidePositioner) {
        store.setInputInsidePopup(true);
      }
    };
  });

  let isNativeInput = $state(untrack(() => render === undefined));
  let isComposing = false;
  let lastActiveIndex: number | null = null;
  let lastSeenInputValue: string | null = null;

  $effect.pre(() => {
    if (!store.open) {
      lastActiveIndex = null;
    }
  });

  const id = $derived(idProp ?? (!isInsidePopup ? store.inputId : undefined));

  function oncompositionstart(): void {
    isComposing = true;
  }

  function oncompositionend(event: CompositionEvent): void {
    isComposing = false;
    const target = event.currentTarget as HTMLInputElement | null;
    if (target && !disabled && !store.readOnly && target.value !== store.inputValue) {
      handleInputChange(target, event);
    }
  }

  function handleInputChange(target: HTMLInputElement, event: Event): void {
    if (disabled || store.readOnly) {
      target.value = store.displayInputValue;
      return;
    }

    if (isComposing && !platform.os.android) {
      if (target.value === '') {
        if (!store.openOnInputClick && store.open && !store.inline) {
          store.setOpen(false, createChangeEventDetails(REASONS.inputClear, event, target));
        } else {
          store.setHighlightedEntry(null, 'none', event);
        }
      }
      return;
    }

    const inputType = (event as InputEvent).inputType;
    const isAutofillLike =
      event.type !== 'compositionend' &&
      (event.type === 'change' || inputType === 'insertReplacementText');

    store.clearInlineInputValue();
    const accepted = store.setInputValue(target.value, REASONS.inputChange, event, {
      isTypedInput: !isAutofillLike,
    });
    if (!accepted) {
      target.value = store.displayInputValue;
      return;
    }
    if (!store.open && !store.inline && !isAutofillLike && target.value.trim() !== '') {
      store.setOpen(true, createChangeEventDetails(REASONS.inputChange, event, target));
    }
  }

  function oninput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    lastSeenInputValue = target.value;
    handleInputChange(target, event);
  }

  function onchange(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    if (lastSeenInputValue !== null && target.value === lastSeenInputValue) {
      // Safari/WebKit fires a trailing native `change` event on blur for a value already
      // handled by `input`; ignore it so it cannot overwrite controlled updates or reopen a closing popup.
      lastSeenInputValue = null;
      return;
    }
    lastSeenInputValue = null;
    if (target.value !== store.displayInputValue || (isComposing && target.value === '')) {
      handleInputChange(target, event);
    }
  }

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    if (store.openOnInputClick && !store.open && !store.inline) {
      store.setOpenMethod('mouse');
      store.setOpen(
        true,
        createChangeEventDetails(REASONS.inputPress, event, event.currentTarget as HTMLElement),
      );
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (disabled) return;

    const isImeEvent = event.isComposing || event.keyCode === 229;
    const target = event.currentTarget as HTMLInputElement;

    if (event.key === 'Home') {
      if (isNativeInput || target.tagName === 'TEXTAREA') {
        event.preventDefault();
        const isGeckoRtl = platform.engine.gecko && direction.current === 'rtl';
        const pos = isGeckoRtl ? target.value.length : 0;
        try {
          target.setSelectionRange(pos, pos);
        } catch {
          // Some input types (e.g. number) do not support setSelectionRange
        }
        target.scrollLeft = isGeckoRtl ? target.scrollWidth : 0;
      }
      return;
    }

    if (event.key === 'End') {
      if (isNativeInput || target.tagName === 'TEXTAREA') {
        event.preventDefault();
        const isGeckoRtl = platform.engine.gecko && direction.current === 'rtl';
        const pos = isGeckoRtl ? 0 : target.value.length;
        try {
          target.setSelectionRange(pos, pos);
        } catch {
          // Some input types do not support setSelectionRange
        }
        target.scrollLeft = isGeckoRtl ? 0 : target.scrollWidth - target.clientWidth;
      }
      return;
    }

    // Navigate from input to chips with ArrowLeft (LTR) or ArrowRight (RTL)
    if (chipsCtx && !store.readOnly) {
      const [prevKey] = getChipNavigationKeys(direction.current);
      if (event.key === prevKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const atStart =
          target.selectionStart === null ||
          (target.selectionStart === 0 && target.selectionEnd === 0);
        if (atStart) {
          const chips = chipsCtx.getChips();
          if (chips.length > 0) {
            event.preventDefault();
            chips[chips.length - 1]?.focus();
            return;
          }
        }
      }
    }

    if (store.grid && (store.open || store.inline)) {
      if (
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        !isImeEvent &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey
      ) {
        const moved = store.moveGridHighlight(
          event.key === 'ArrowLeft' ? 'left' : 'right',
          direction.current === 'rtl',
          event,
        );
        if (moved) {
          event.preventDefault();
          return;
        }
      }
    }

    if (event.key === 'ArrowDown') {
      if (isImeEvent || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      event.preventDefault();
      if (!store.open && !store.inline) {
        store.setOpenMethod('keyboard');
        const shouldHighlight = !store.hasEditedInput && !(store.freeSolo && !store.autoHighlight);
        store.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event, target));
        if (shouldHighlight) {
          queueMicrotask(() => {
            if (store.open) {
              store.highlightSelectedOr('first', event);
            }
          });
        }
      } else if (store.grid) {
        store.moveGridHighlight('down', direction.current === 'rtl', event);
      } else {
        store.moveHighlight(1, event);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (isImeEvent || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      event.preventDefault();
      if (!store.open && !store.inline) {
        store.setOpenMethod('keyboard');
        const shouldHighlight = !store.hasEditedInput && !(store.freeSolo && !store.autoHighlight);
        store.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event, target));
        if (shouldHighlight) {
          queueMicrotask(() => {
            if (store.open) {
              store.highlightSelectedOr('last', event);
            }
          });
        }
      } else if (store.grid) {
        store.moveGridHighlight('up', direction.current === 'rtl', event);
      } else {
        store.moveHighlight(-1, event);
      }
      return;
    }

    // Space types into a non-empty input, and otherwise selects the highlighted item.
    if (!isImeEvent && event.key === ' ' && store.open && target.value === '') {
      stopEvent(event);
      if (store.highlightedElement && !store.readOnly) {
        store.selectHighlighted(event);
      }
      return;
    }

    if (event.key === 'Enter' && (store.open || store.inline)) {
      if (isImeEvent) {
        return;
      }
      if (store.highlightedElement) {
        event.preventDefault();
        if (!store.readOnly) {
          store.selectHighlighted(event);
        }
      } else if (store.open && !store.inline) {
        store.setOpen(false, createChangeEventDetails(REASONS.none, event, target));
      }
      return;
    }

    if (event.key === 'Escape') {
      if (store.inline || store.open || store.mounted) {
        // Open Escape is handled by `createDismiss` via `referenceInteractionProps` so nested
        // floating trees (e.g. Combobox inside Dialog) coordinate cleanly.
        return;
      }
      // Closed popup: clear input / value if non-empty and stop propagation
      if (store.readOnly) return;
      if (store.multiple) {
        const hasMultiple =
          (Array.isArray(store.value) && store.value.length > 0) || store.inputValue.length > 0;
        if (hasMultiple) {
          event.preventDefault();
          event.stopPropagation();
          store.clear(event);
        }
      } else if (!store.freeSolo) {
        if (store.inputValue.length > 0 || store.hasSelectedValue) {
          event.preventDefault();
          event.stopPropagation();
          store.setInputValue('', REASONS.inputClear, event);
        }
      }
      return;
    }

    if (
      event.key === 'Backspace' &&
      !store.readOnly &&
      store.multiple &&
      store.inputValue === '' &&
      Array.isArray(store.value) &&
      store.value.length > 0
    ) {
      const renderedChips = chipsCtx?.getChips() ?? [];
      if (renderedChips.length > 0) {
        store.removeChipAtIndex(renderedChips.length - 1, event, REASONS.none);
      } else {
        store.removeChipAtIndex(store.value.length - 1, event, REASONS.none);
      }
    }
  }

  function onfocus(): void {
    lastSeenInputValue = null;
    if (!isInsidePositioner) {
      setFieldFocused(true);
    }
    if (store.inline && lastActiveIndex !== null) {
      const idx = lastActiveIndex;
      lastActiveIndex = null;
      const items = store.getConnectedItems();
      const targetItem = items[idx];
      if (targetItem) {
        store.setHighlightedEntry(targetItem, 'none');
      }
    }
  }

  function onblur(): void {
    if (!isInsidePositioner) {
      setFieldFocused(false);
      fieldCtx.setTouched(true);
      if (fieldCtx.validationMode === 'onBlur') {
        fieldCtx.validation.commit(store.freeSolo ? store.inputValue : store.value);
      }
    }
    if (store.inline && store.activeIndex !== null && store.autoHighlightMode !== 'always') {
      lastActiveIndex = store.activeIndex;
      store.setHighlightedEntry(null, 'none');
    }
  }

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const input = node as HTMLInputElement;
    untrack(() => {
      inputEl = input;
      isNativeInput = node.tagName === 'INPUT';
      const inside = isInsidePositioner || store.inline;
      if (!store.freeSolo && inside && !store.hasInputValue && store.inputValue !== '') {
        store.setInputValue('', REASONS.none);
      }
      store.setInputInsidePopup(inside);
      store.setInputElement(input);
      if (store.freeSolo && !isInsidePositioner) {
        fieldCtx.validation.inputRef.current = input;
      }
    });
    return () => {
      untrack(() => {
        if (inputEl === input) {
          inputEl = null;
        }
        if (store.inputElement === input) {
          store.setInputElement(null);
        }
        if (store.freeSolo && fieldCtx.validation.inputRef.current === input) {
          fieldCtx.validation.inputRef.current = null;
        }
      });
    };
  };

  const labelledBy = $derived(!isInsidePositioner ? labelableCtx.labelId : undefined);
  const exposeComboboxSemantics = $derived(isNativeInput || store.open || store.inline);

  const componentState = $derived<ComboboxInputState>({
    ...(isInsidePositioner
      ? {
          disabled: false,
          touched: false,
          dirty: false,
          valid: null,
          filled: false,
          focused: false,
        }
      : fieldCtx.state),
    open: store.open,
    disabled,
    readOnly: store.readOnly,
    popupSide: getPopupSide(store),
    listEmpty: store.isListEmpty,
  });

  const renderProps = $derived([
    store.referenceInteractionProps,
    {
      id,
      role: exposeComboboxSemantics ? 'combobox' : undefined,
      name: store.inputOwnsFormValue ? store.name : undefined,
      form: store.form,
      value: store.displayInputValue,
      disabled,
      readonly: store.readOnly || undefined,
      required: store.freeSolo ? store.required : undefined,
      ...(isNativeInput
        ? {
            autocomplete: 'off',
            autocorrect: 'off',
            autocapitalize: 'none',
            spellcheck: false,
          }
        : {}),
      'aria-autocomplete': exposeComboboxSemantics
        ? store.readOnly
          ? ('none' as const)
          : store.autoComplete
        : undefined,
      'aria-haspopup': exposeComboboxSemantics
        ? ((store.grid ? 'grid' : 'listbox') as 'grid' | 'listbox')
        : undefined,
      'aria-expanded': exposeComboboxSemantics
        ? store.open || store.inline
          ? 'true'
          : 'false'
        : undefined,
      'aria-controls':
        exposeComboboxSemantics && (store.open || store.inline) ? store.listId : undefined,
      'aria-activedescendant':
        exposeComboboxSemantics && (store.open || store.inline) ? store.highlightedId : undefined,
      'aria-required': store.required ? 'true' : undefined,
      'aria-readonly': store.readOnly ? 'true' : undefined,
      'aria-labelledby': labelledBy,
      oncompositionstart,
      oncompositionend,
      oninput,
      onchange,
      onclick,
      onkeydown,
      onfocus,
      onblur,
    },
    restProps,
    (props: Record<string, any>) => fieldCtx.validation.getValidationProps(disabled, props),
  ]);
</script>

{#if store.open && focusManagerModal}
  <ComboboxInternalDismissButton position="start" />
{/if}
<Render
  defaultTagName="input"
  {render}
  state={componentState}
  stateAttributesMapping={inputStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={inputAttachment}
  props={renderProps}
/>
