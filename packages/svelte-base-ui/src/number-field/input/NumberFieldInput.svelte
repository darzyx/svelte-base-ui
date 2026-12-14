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
    ANY_MINUS_RE,
    ANY_PLUS_DETECT_RE,
    ANY_PLUS_RE,
    FORMAT_CONTROL_DETECT_RE,
    formatNumber,
    getNumberLocaleDetails,
    isNumeralChar,
    parseNumber,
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
      const amount = nf.getStepAmount(event);
      const changed = nf.incrementValue(amount, {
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
    const parsedValue = parseNumber(nf.inputValue, nf.locale, formatOptions);
    if (parsedValue === null) {
      return;
    }

    const hasRoundingOptions = hasNumberFormatRoundingOptions(formatOptions);

    let committed: number | null;
    if (!hadManualInput && !hasRoundingOptions) {
      committed = nf.value;
    } else if (hasRoundingOptions) {
      committed = removeFloatingPointErrors(parsedValue, formatOptions);
    } else {
      committed = parsedValue;
    }

    const nextEventDetails = createGenericEventDetails(REASONS.inputBlur, event);
    const prevValue = nf.value;
    const shouldUpdateValue = prevValue !== committed;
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

    nf.allowInputSync = false;
    const targetValue = target.value;

    if (targetValue.trim() === '') {
      nf.setInputValue(targetValue);
      nf.setValue(null, createChangeEventDetails(REASONS.inputClear, event));
      return;
    }

    const allowedNonNumericKeys = nf.getAllowedNonNumericKeys();
    const isValidCharacterString = Array.from(targetValue).every(
      (ch) =>
        isNumeralChar(ch) ||
        ANY_MINUS_DETECT_RE.test(ch) ||
        allowedNonNumericKeys.has(ch) ||
        FORMAT_CONTROL_DETECT_RE.test(ch),
    );

    if (!isValidCharacterString) {
      target.value = nf.inputValue;
      return;
    }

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
    const allowedNonNumericKeys = nf.getAllowedNonNumericKeys();

    let isAllowedNonNumericKey = allowedNonNumericKeys.has(event.key);

    const { decimal, currency, percentSign } = getNumberLocaleDetails(nf.locale, nf.format);

    const target = event.currentTarget as HTMLInputElement;
    const selectionStart = target.selectionStart;
    const selectionEnd = target.selectionEnd;
    const currentInputValue = nf.inputValue;
    const isAllSelected = selectionStart === 0 && selectionEnd === currentInputValue.length;

    const selectionContainsIndex = (index: number) =>
      selectionStart != null &&
      selectionEnd != null &&
      index >= selectionStart &&
      index < selectionEnd;

    const signGroups = [
      [ANY_MINUS_DETECT_RE, ANY_MINUS_RE],
      [ANY_PLUS_DETECT_RE, ANY_PLUS_RE],
    ] as const;
    signGroups.forEach(([detectRe, globalRe]) => {
      if (
        detectRe.test(event.key) &&
        Array.from(allowedNonNumericKeys).some((k) => detectRe.test(k))
      ) {
        const existingIndex = currentInputValue.search(globalRe);
        const isReplacingExisting = existingIndex !== -1 && selectionContainsIndex(existingIndex);
        isAllowedNonNumericKey =
          !(
            ANY_MINUS_DETECT_RE.test(currentInputValue) ||
            ANY_PLUS_DETECT_RE.test(currentInputValue)
          ) ||
          isAllSelected ||
          isReplacingExisting;
      }
    });

    [decimal, currency, percentSign].forEach((symbol) => {
      if (symbol && event.key === symbol) {
        const symbolIndex = currentInputValue.indexOf(symbol);
        const isSymbolHighlighted = selectionContainsIndex(symbolIndex);
        isAllowedNonNumericKey = symbolIndex === -1 || isAllSelected || isSymbolHighlighted;
      }
    });

    const isNavigateKey = NAVIGATE_KEYS.has(event.key);
    const isStepKey = event.key === 'ArrowUp' || event.key === 'ArrowDown';

    if (
      event.which === 229 ||
      event.keyCode === 229 ||
      (event.altKey && !isStepKey) ||
      event.ctrlKey ||
      event.metaKey ||
      isAllowedNonNumericKey ||
      isNumeralChar(event.key) ||
      isNavigateKey
    ) {
      return;
    }

    let boundaryValue: number | null = null;
    if (event.key === 'Home' && nf.min != null) {
      boundaryValue = nf.min;
    } else if (event.key === 'End' && nf.max != null) {
      boundaryValue = nf.max;
    }

    if (event.key.length > 1 && !isStepKey && boundaryValue === null) {
      return;
    }

    const currentValue = hadManualInput
      ? parseNumber(currentInputValue, nf.locale, nf.format)
      : null;

    const amount = nf.getStepAmount(event);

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

      changed = nf.incrementValue(amount, {
        direction: event.key === 'ArrowUp' ? 1 : -1,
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
