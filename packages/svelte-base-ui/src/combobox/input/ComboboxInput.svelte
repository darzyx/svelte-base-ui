<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { contains } from '../../floating/index.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import { useComboboxRootContext } from '../ComboboxContext.svelte.js';
  import type { ComboboxInputProps, ComboboxInputState } from '../types.js';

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
  const fieldCtx = useFieldRootContext();
  const labelableCtx = useLabelableContext();

  const disabled = $derived(disabledProp || store.disabled);
  const id = $derived(idProp ?? store.inputId);

  function oninput(event: Event): void {
    if (disabled || store.readOnly) {
      (event.currentTarget as HTMLInputElement).value = store.displayInputValue;
      return;
    }
    store.clearInlineInputValue();
    const target = event.currentTarget as HTMLInputElement;
    const accepted = store.setInputValue(target.value, REASONS.inputChange, event);
    if (!accepted) {
      target.value = store.displayInputValue;
      return;
    }
    if (!store.open && !store.inline) {
      store.setOpen(true, createChangeEventDetails(REASONS.inputChange, event, target));
    }
  }

  function onclick(event: MouseEvent): void {
    if (disabled) return;
    if (store.openOnInputClick && !store.open && !store.inline) {
      store.setOpen(
        true,
        createChangeEventDetails(REASONS.inputPress, event, event.currentTarget as HTMLElement),
      );
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (disabled || store.readOnly) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!store.open && !store.inline) {
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.listNavigation, event, event.currentTarget as HTMLElement),
        );
        queueMicrotask(() => store.highlightSelectedOr('first'));
      } else {
        store.moveHighlight(1);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!store.open && !store.inline) {
        store.setOpen(
          true,
          createChangeEventDetails(REASONS.listNavigation, event, event.currentTarget as HTMLElement),
        );
        queueMicrotask(() => store.highlightSelectedOr('last'));
      } else {
        store.moveHighlight(-1);
      }
      return;
    }

    if (event.key === 'Home' && (store.open || store.inline)) {
      if (store.highlightedElement) {
        event.preventDefault();
        store.moveHighlight('first');
      }
      return;
    }

    if (event.key === 'End' && (store.open || store.inline)) {
      if (store.highlightedElement) {
        event.preventDefault();
        store.moveHighlight('last');
      }
      return;
    }

    if (event.key === 'Enter' && (store.open || store.inline)) {
      if (store.selectHighlighted(event)) {
        event.preventDefault();
      }
      return;
    }

    if (event.key === 'Escape') {
      // When open in popup mode, let ComboboxRoot's createDismiss handle Escape so
      // nested FloatingTree popups (e.g. Dialog) don't also dismiss on the same keydown.
      if (!store.open || store.inline) {
        if (store.inputValue.length > 0 && !store.freeSolo) {
          event.preventDefault();
          store.setInputValue('', REASONS.inputClear, event);
        }
      }
      return;
    }

    if (
      event.key === 'Backspace' &&
      store.multiple &&
      store.inputValue === '' &&
      Array.isArray(store.value) &&
      store.value.length > 0
    ) {
      store.removeChipValue(store.value[store.value.length - 1], event);
    }
  }

  function onfocus(): void {
    fieldCtx.setFocused(true);
  }

  function onblur(event: FocusEvent): void {
    fieldCtx.setFocused(false);
    fieldCtx.setTouched(true);
    if (fieldCtx.validationMode === 'onBlur') {
      fieldCtx.validation.commit(store.value);
    }
    if (store.open && !store.inline) {
      const next = event.relatedTarget as Element | null;
      const staysInside =
        next != null &&
        (contains(store.popupElement, next) ||
          contains(store.positionerElement, next) ||
          contains(store.triggerElement, next) ||
          contains(store.clearElement, next) ||
          contains(store.chipsElement, next) ||
          contains(store.inputGroupElement, next) ||
          contains(store.inputElement, next));
      if (!staysInside) {
        store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
      }
    }
  }

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const input = node as HTMLInputElement;
    untrack(() => {
      store.setInputElement(input);
      if (store.freeSolo) {
        fieldCtx.validation.inputRef.current = input;
      }
    });
    return () => {
      untrack(() => {
        if (store.inputElement === input) {
          store.setInputElement(null);
        }
        if (store.freeSolo && fieldCtx.validation.inputRef.current === input) {
          fieldCtx.validation.inputRef.current = null;
        }
      });
    };
  };

  const labelledBy = $derived(store.labelId ?? labelableCtx.labelId);

  const componentState = $derived<ComboboxInputState>({
    ...fieldCtx.state,
    open: store.open,
    disabled,
    readOnly: store.readOnly,
  });

  const renderProps = $derived([
    {
      id,
      type: 'text',
      role: 'combobox',
      name: store.freeSolo ? store.name : undefined,
      value: store.displayInputValue,
      disabled,
      readonly: store.readOnly,
      required: store.freeSolo ? store.required : undefined,
      autocomplete: 'off',
      autocorrect: 'off',
      autocapitalize: 'none',
      spellcheck: false,
      'aria-autocomplete': store.readOnly ? ('none' as const) : store.autoComplete,
      'aria-haspopup': 'listbox' as const,
      'aria-expanded': store.open || store.inline ? 'true' : 'false',
      'aria-controls': store.mounted || store.inline ? store.floatingId : undefined,
      'aria-activedescendant': store.open || store.inline ? store.highlightedId : undefined,
      'aria-labelledby': labelledBy,
      oninput,
      onclick,
      onkeydown,
      onfocus,
      onblur,
    },
    restProps,
    (props: Record<string, any>) => fieldCtx.validation.getValidationProps(disabled, props),
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={componentState}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={inputAttachment}
  props={renderProps}
/>
