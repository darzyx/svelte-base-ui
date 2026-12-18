<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { warn } from '../../utils/log.js';
  import { isDev } from '../../utils/env.js';
  import { activeElement } from '../../floating/utils/element.js';
  import {
    createRegisterFieldControl,
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useFormContext } from '../../internals/form-context/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import {
    ANY_MINUS_DETECT_RE,
    FORMAT_CONTROL_DETECT_RE,
    formatNumber,
    getNumberLocaleDetails,
    isNumeralChar,
    parseNumber,
    SIGN_RE,
  } from '../utils/parse.js';
  import {
    hasNumberFormatRoundingOptions,
    removeFloatingPointErrors,
    type NumberFormatOptionsWithRounding,
  } from '../utils/validate.js';
  import type { NumberFieldInputProps } from '../types.js';

  const NAVIGATE_KEYS = new Set([
    'Backspace',
    'Delete',
    'ArrowLeft',
    'ArrowRight',
    'Tab',
    'Enter',
    'Escape',
  ]);

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: NumberFieldInputProps = $props();

  const nf = useNumberFieldContext();
  const field = useFieldRootContext();
  const formCtx = useFormContext();
  const labelable = useLabelableContext();

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const controlRef: { current: HTMLElement | null } = { current: null };

  const setFocused = createSetFieldFocused(
    () => nf.disabled,
    () => inputEl,
  );

  let blockRevalidation = false;
  let pendingCaret = $state<number | null>(null);

  createRegisterFieldControl({
    controlRef,
    id: () => nf.id,
    value: () => nf.value,
    getFormValue: () => nf.value,
    enabled: () => !nf.disabled,
    name: () => nf.nameProp,
  });

  // Restore caret position after paste splices text into inputValue
  $effect(() => {
    void nf.inputValue;
    if (pendingCaret != null) {
      const caret = pendingCaret;
      pendingCaret = null;
      const el = inputEl;
      if (el) {
        try {
          el.setSelectionRange(caret, caret);
        } catch {
          // Ignore selection errors on unsupported input types
        }
      }
    }
  });

  // Revalidate and clear form errors when numeric value changes (post-DOM update so hidden input validity is fresh)
  let prevTrackedValue = untrack(() => nf.value);
  $effect(() => {
    const current = nf.value;
    if (current === prevTrackedValue) {
      return;
    }
    prevTrackedValue = current;
    formCtx.clearErrors(nf.name);

    if (blockRevalidation && !field.shouldValidateOnChange()) {
      blockRevalidation = false;
      return;
    }

    field.validation.change(current);
  });

  // Non-passive native wheel listener so preventDefault stops page scroll, matching upstream
  $effect(() => {
    const el = inputEl;
    if (!el || nf.disabled || nf.readOnly || !nf.allowWheelScrub) {
      return undefined;
    }

    function handleWheel(event: WheelEvent): void {
      if (event.ctrlKey || activeElement(ownerDocument(el)) !== el) {
        return;
      }

      const isHorizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const delta = event.shiftKey && isHorizontal ? event.deltaX : event.deltaY;
      if (delta === 0 || (!event.shiftKey && isHorizontal)) {
        return;
      }

      event.preventDefault();
      nf.allowInputSync = true;
      const changed = nf.incrementValue({
        direction: delta > 0 ? -1 : 1,
        reason: REASONS.wheel,
        event,
      });
      if (changed) {
        nf.onValueCommitted(nf.lastChangedValue, createGenericEventDetails(REASONS.wheel, event));
      }
    }

    return addEventListener(el, 'wheel', handleWheel, { passive: false });
  });

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const input = node as HTMLInputElement;
    untrack(() => {
      inputEl = input;
      controlRef.current = input;
      nf.setInputElement(input);
    });
    return () => {
      untrack(() => {
        if (inputEl === input) {
          inputEl = null;
          controlRef.current = null;
          nf.setInputElement(null);
        }
      });
    };
  };

  function onfocus(event: FocusEvent): void {
    if (event.defaultPrevented || nf.disabled) {
      return;
    }
    setFocused(true);
  }

  function onblur(event: FocusEvent): void {
    if (event.defaultPrevented || nf.disabled) {
      return;
    }

    field.setTouched(true);
    setFocused(false);

    if (nf.readOnly) {
      return;
    }

    const hadManualInput = !nf.allowInputSync;
    const hadPendingProgrammaticChange = nf.hasPendingCommit;
    nf.allowInputSync = true;

    if (nf.inputValue.trim() === '') {
      const clearDetails = createChangeEventDetails(REASONS.inputClear, event);
      nf.setValue(null, clearDetails);
      if (clearDetails.isCanceled) {
        return;
      }
      if (field.validationMode === 'onBlur') {
        field.validation.commit(null);
      }
      if (hadManualInput || hadPendingProgrammaticChange || nf.value !== null) {
        nf.onValueCommitted(null, createGenericEventDetails(REASONS.inputClear, event));
      }
      return;
    }

    const formatOptions = nf.format as NumberFormatOptionsWithRounding | undefined;

    // Without a manual edit, the visible text is purely formatted display, so keep the
    // authoritative numeric value rather than re-parsing it: rounded text discards precision,
    // and compact text (`1.2K`) can't be reversed (e.g. focus/blur with no edits, or blur after
    // a programmatic change).
    let committed = hadManualInput
      ? parseNumber(nf.inputValue, nf.locale, formatOptions)
      : nf.value;
    if (hadManualInput && committed === null) {
      return;
    }

    // Explicit rounding options apply to the committed value, whether typed or external. Avoid
    // applying Intl's default precision unless the format opts into rounding.
    if (committed !== null && hasNumberFormatRoundingOptions(formatOptions)) {
      committed = removeFloatingPointErrors(committed, formatOptions);
    }

    const nextEventDetails = createGenericEventDetails(REASONS.inputBlur, event);
    const prevValue = nf.value;
    // A `NaN` value never equals itself, so don't treat it as changed on every blur
    const shouldUpdateValue = prevValue !== committed && !Number.isNaN(committed);
    const shouldCommit = hadManualInput || shouldUpdateValue || hadPendingProgrammaticChange;

    let committedValue = committed;
    if (shouldUpdateValue) {
      const changeDetails = createChangeEventDetails(REASONS.inputBlur, event);
      blockRevalidation = true;
      nf.setValue(committed, changeDetails);
      if (changeDetails.isCanceled) {
        blockRevalidation = false;
        return;
      }
      committedValue = nf.lastChangedValue;
      if (committedValue === prevValue) {
        blockRevalidation = false;
      }
    }

    if (field.validationMode === 'onBlur') {
      field.validation.commit(committedValue);
    }
    if (shouldCommit) {
      nf.onValueCommitted(committedValue, nextEventDetails);
    }

    const canonicalText = formatNumber(committedValue, nf.locale, formatOptions);
    if (nf.inputValue !== canonicalText) {
      nf.setInputValue(canonicalText);
    }
  }

  function oninput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement;
    if (event.defaultPrevented || nf.disabled || nf.readOnly) {
      target.value = nf.inputValue;
      return;
    }

    const targetValue = target.value;

    if (targetValue.trim() === '') {
      nf.allowInputSync = false;
      nf.setInputValue(targetValue);
      nf.setValue(null, createChangeEventDetails(REASONS.inputClear, event));
      return;
    }

    const keySet = nf.allowNegative ? 'signedKeys' : 'keys';
    const details = getNumberLocaleDetails(nf.locale, nf.format);
    const allowedKeys = details[keySet];
    const isValidCharacterString = Array.from(targetValue).every(
      (ch) =>
        isNumeralChar(ch) ||
        ANY_MINUS_DETECT_RE.test(ch) ||
        allowedKeys.includes(ch) ||
        FORMAT_CONTROL_DETECT_RE.test(ch),
    );

    // A rejected change leaves the synced text in place, so it doesn't count as a manual edit
    if (!isValidCharacterString) {
      target.value = nf.inputValue;
      return;
    }

    nf.allowInputSync = false;
    const parsedValue = parseNumber(targetValue, nf.locale, nf.format);

    nf.setInputValue(targetValue);

    if (parsedValue !== null) {
      nf.setValue(parsedValue, createChangeEventDetails(REASONS.inputChange, event));
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || nf.readOnly || nf.disabled) {
      return;
    }

    const hadManualInput = !nf.allowInputSync;
    const keySet = nf.allowNegative ? 'signedKeys' : 'keys';
    const details = getNumberLocaleDetails(nf.locale, nf.format);
    const allowedKeys = details[keySet];

    const key = event.key;
    let isAllowedNonNumericKey = key.length === 1 && allowedKeys.includes(key);

    const { decimal, currency, percentSign } = details;

    const target = event.currentTarget as HTMLInputElement;
    const { selectionStart, selectionEnd } = target;
    const currentInputValue = nf.inputValue;

    // A sign or formatting symbol can replace the existing one in the selection.
    if (
      isAllowedNonNumericKey &&
      (SIGN_RE.test(key) || [decimal, currency, percentSign].includes(key))
    ) {
      const index = SIGN_RE.test(key)
        ? currentInputValue.search(SIGN_RE)
        : currentInputValue.indexOf(key);
      isAllowedNonNumericKey =
        index < 0 ||
        (selectionStart != null &&
          selectionEnd != null &&
          selectionStart <= index &&
          index < selectionEnd);
    }

    const isStepKey = key === 'ArrowUp' || key === 'ArrowDown';

    if (
      event.which === 229 ||
      event.keyCode === 229 ||
      (event.altKey && !isStepKey) ||
      event.ctrlKey ||
      event.metaKey ||
      isAllowedNonNumericKey ||
      isNumeralChar(key) ||
      NAVIGATE_KEYS.has(key)
    ) {
      return;
    }

    let boundaryValue: number | null = null;
    if (key === 'Home' && nf.min != null) {
      boundaryValue = nf.min;
    } else if (key === 'End' && nf.max != null) {
      boundaryValue = nf.max;
    }

    if (key.length > 1 && !isStepKey && boundaryValue === null) {
      return;
    }

    const currentValue = hadManualInput
      ? parseNumber(currentInputValue, nf.locale, nf.format)
      : null;

    event.preventDefault();
    event.stopPropagation();

    const commitDetails = createGenericEventDetails(REASONS.keyboard, event);

    let changed = false;
    if (isStepKey || boundaryValue !== null) {
      nf.allowInputSync = true;
    }
    if (isStepKey) {
      if (!hadManualInput) {
        nf.lastChangedValue = nf.valueRef.current;
      }

      changed = nf.incrementValue({
        direction: key === 'ArrowUp' ? 1 : -1,
        currentValue,
        event,
        reason: REASONS.keyboard,
      });
    } else if (boundaryValue !== null) {
      changed = nf.setValue(boundaryValue, createChangeEventDetails(REASONS.keyboard, event));
    }

    if (changed) {
      nf.onValueCommitted(nf.lastChangedValue, commitDetails);
    }
  }

  function onpaste(event: ClipboardEvent): void {
    if (event.defaultPrevented || nf.readOnly || nf.disabled) {
      return;
    }

    let pastedData: string;

    try {
      pastedData = event.clipboardData?.getData('text/plain') ?? '';
    } catch {
      if (isDev()) {
        warn('<NumberField.Input> could not read clipboard text during paste handling.');
      }
      return;
    }

    event.preventDefault();

    const input = event.currentTarget as HTMLInputElement;
    const selectionStart = input.selectionStart ?? nf.inputValue.length;
    const selectionEnd = input.selectionEnd ?? nf.inputValue.length;
    const nextText =
      nf.inputValue.slice(0, selectionStart) + pastedData + nf.inputValue.slice(selectionEnd);

    const parsedValue = parseNumber(nextText, nf.locale, nf.format);

    if (parsedValue !== null) {
      const nextCaret = selectionStart + pastedData.length;
      nf.allowInputSync = false;
      pendingCaret = nextCaret;
      nf.setValue(parsedValue, createChangeEventDetails(REASONS.inputPaste, event));
      nf.setInputValue(nextText);
      // Sync DOM value and caret immediately as well so synchronous assertions observe them
      input.value = nextText;
      try {
        input.setSelectionRange(nextCaret, nextCaret);
      } catch {
        // Ignore on input types without selection range
      }
    }
  }

  const renderProps = $derived([
    {
      id: nf.id,
      form: nf.form,
      type: 'text',
      role: 'textbox',
      inputmode: nf.inputMode,
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: false,
      value: nf.inputValue,
      disabled: nf.disabled,
      readonly: nf.readOnly,
      required: nf.required,
      'aria-roledescription': 'Number field',
      'aria-invalid': !nf.disabled && field.invalid ? 'true' : undefined,
      'aria-labelledby': labelable.labelId,
      oninput,
      onkeydown,
      onpaste,
      onfocus,
      onblur,
    },
    restProps,
    (props: Record<string, any>) => field.validation.getValidationProps(nf.disabled, props),
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={nf.state}
  stateAttributesMapping={numberFieldStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={inputAttachment}
  props={renderProps}
/>
