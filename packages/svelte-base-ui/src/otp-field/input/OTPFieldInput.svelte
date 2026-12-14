<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { createSetFieldFocused } from '../../internals/field-root-context/index.js';
  import { platform } from '../../utils/platform/index.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    otpInputStateAttributesMapping,
    useOTPFieldContext,
  } from '../OTPFieldContext.svelte.js';
  import {
    normalizeOTPValueWithDetails,
    removeOTPCharacter,
    replaceOTPValue,
  } from '../otp.js';
  import type { OTPFieldInputProps, OTPFieldInputState } from '../types.js';

  let {
    'aria-label': externalAriaLabel,
    'aria-labelledby': externalAriaLabelledBy,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: OTPFieldInputProps = $props();

  const otp = useOTPFieldContext();
  const direction = useDirection();

  const initialRenderIndex = otp.assignRenderIndex();
  let getRegisteredIndex = $state<(() => number) | null>(null);
  let inputEl = $state.raw<HTMLInputElement | null>(null);
  let composingValue = $state<string | null>(null);

  const index = $derived(getRegisteredIndex?.() ?? initialRenderIndex);
  const chars = $derived(Array.from(otp.value));
  const slotValue = $derived(chars[index] ?? '');
  const ariaLabel = $derived(index === 0 ? undefined : externalAriaLabel);
  const inheritedLabel = $derived(externalAriaLabelledBy ?? otp.inputAriaLabelledBy);
  const ariaLabelledBy = $derived(ariaLabel == null ? inheritedLabel : undefined);

  const setFieldFocused = createSetFieldFocused(
    () => otp.disabled,
    () => inputEl,
    (v) => otp.setFocused(v),
  );

  // Dev warning if `aria-label` is provided on the first slot without an associated label
  let hasWarnedAriaLabel = false;
  $effect(() => {
    if (
      index !== 0 ||
      externalAriaLabel == null ||
      inputEl?.labels?.length ||
      hasWarnedAriaLabel
    ) {
      return;
    }
    hasWarnedAriaLabel = true;
    console.warn(
      'Base UI: <OTPField.Input> ignores `aria-label` on the first input. Use a `<label>` or `<Field.Label>` to label the OTP field.',
    );
  });

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const el = node as HTMLInputElement;
    const reg = otp.registerInput(el);
    untrack(() => {
      inputEl = el;
      getRegisteredIndex = reg.getIndex;
    });
    return () => {
      reg.unregister();
      untrack(() => {
        if (inputEl === el) {
          inputEl = null;
        }
        getRegisteredIndex = null;
      });
    };
  };

  function stopEvent(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
  }

  function commitValue(
    rawValue: string,
    reason: typeof REASONS.inputChange | typeof REASONS.inputPaste,
    event: Event,
    target: HTMLInputElement,
  ): void {
    const [nextDigits, didReject] = normalizeOTPValueWithDetails(
      rawValue,
      otp.length,
      otp.validationType,
      otp.normalizeValue,
    );

    if (didReject) {
      otp.reportValueInvalid(rawValue, createGenericEventDetails(reason, event));
    }

    if (nextDigits === '') {
      if (reason === REASONS.inputChange) {
        if (rawValue === '') {
          otp.setValue(
            removeOTPCharacter(otp.value, index),
            createChangeEventDetails(REASONS.inputClear, event),
          );
        } else if (slotValue !== '') {
          target.value = slotValue;
          target.select();
        } else {
          target.value = '';
        }
      }
      return;
    }

    const nextChars = Array.from(nextDigits);
    const nextValue = replaceOTPValue(
      otp.value,
      index,
      nextDigits,
      otp.length,
      otp.validationType,
      otp.normalizeValue,
    );
    const committed = otp.setValue(nextValue, createChangeEventDetails(reason, event));

    if (committed != null) {
      otp.queueFocusInput(Math.min(index + nextChars.length, otp.length - 1), committed);
    } else {
      target.value = slotValue;
      if (
        reason === REASONS.inputChange &&
        nextValue === otp.value &&
        index < otp.length - 1
      ) {
        otp.focusInput(Math.min(index + nextChars.length, otp.length - 1));
      }
    }
  }

  let handledByInput = false;

  function handleValueEvent(event: Event, source: 'input' | 'change'): void {
    if (source === 'input') {
      handledByInput = true;
      queueMicrotask(() => {
        handledByInput = false;
      });
    } else if (handledByInput) {
      return;
    }

    if (event.defaultPrevented || otp.disabled || otp.readOnly) {
      if (otp.disabled || otp.readOnly) {
        (event.currentTarget as HTMLInputElement).value = composingValue ?? slotValue;
      }
      return;
    }
    const target = event.currentTarget as HTMLInputElement;
    if (composingValue !== null) {
      composingValue = target.value;
      return;
    }
    commitValue(target.value, REASONS.inputChange, event, target);
  }

  function onpaste(event: ClipboardEvent): void {
    if (event.defaultPrevented || otp.disabled || otp.readOnly) {
      if (otp.disabled || otp.readOnly) {
        (event.currentTarget as HTMLInputElement).value = composingValue ?? slotValue;
      }
      return;
    }
    let pasted: string;
    try {
      pasted = event.clipboardData?.getData('text/plain') ?? '';
    } catch {
      console.warn(
        'Base UI: <OTPField.Input> could not read clipboard text during paste handling.',
      );
      return;
    }
    event.preventDefault();
    commitValue(pasted, REASONS.inputPaste, event, event.currentTarget as HTMLInputElement);
  }

  function onmousedown(event: MouseEvent): void {
    if (event.defaultPrevented || otp.disabled) return;
    event.preventDefault();
    otp.focusInput(index);
  }

  function onfocus(event: FocusEvent): void {
    if (event.defaultPrevented || otp.disabled) return;
    setFieldFocused(true);
    otp.handleInputFocus(index, event);
  }

  function onblur(event: FocusEvent): void {
    if (event.defaultPrevented) return;
    otp.handleInputBlur(event);
  }

  function oncompositionstart(): void {
    // Some Android keyboards report all text as always-composing, so Android keeps
    // committing through `oninput`/`onchange`.
    if (!platform.os.android) {
      composingValue = slotValue;
    }
  }

  function oncompositionend(event: CompositionEvent): void {
    if (composingValue === null) return;
    const target = event.currentTarget as HTMLInputElement;
    composingValue = null;
    if (!otp.disabled && !otp.readOnly) {
      commitValue(target.value, REASONS.inputChange, event, target);
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || otp.disabled || composingValue !== null) return;
    const firstIndex = 0;
    const lastIndex = Math.max(otp.length - 1, firstIndex);
    const endTargetIndex = Math.min(otp.value.length, lastIndex);
    const hasBoundaryModifier = (event.ctrlKey || event.metaKey) && !event.altKey;
    const isRtl = direction.current === 'rtl';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';

    if (event.key === prevKey) {
      stopEvent(event);
      otp.focusInput(hasBoundaryModifier ? firstIndex : Math.max(firstIndex, index - 1));
      return;
    }
    if (event.key === nextKey) {
      stopEvent(event);
      otp.focusInput(hasBoundaryModifier ? endTargetIndex : Math.min(lastIndex, index + 1));
      return;
    }
    if (event.key === 'Home' || event.key === 'ArrowUp') {
      stopEvent(event);
      otp.focusInput(firstIndex);
      return;
    }
    if (event.key === 'End' || event.key === 'ArrowDown') {
      stopEvent(event);
      otp.focusInput(endTargetIndex);
      return;
    }
    if (otp.readOnly) return;

    function setKeyboardValue(nextValue: string, targetIndex: number): void {
      const committed = otp.setValue(
        nextValue,
        createChangeEventDetails(REASONS.keyboard, event),
      );
      if (committed != null) {
        otp.queueFocusInput(targetIndex, committed);
      }
    }

    if (event.key === 'Backspace' && hasBoundaryModifier) {
      stopEvent(event);
      setKeyboardValue('', firstIndex);
      return;
    }

    if (event.key === 'Delete') {
      stopEvent(event);
      setKeyboardValue(removeOTPCharacter(otp.value, index), index);
      return;
    }

    const target = event.currentTarget as HTMLInputElement;
    const inputValue = target.value;
    const fullSelection = target.selectionStart === 0 && target.selectionEnd === inputValue.length;

    if (event.key.length === 1 && fullSelection && slotValue === event.key) {
      stopEvent(event);
      if (index < otp.length - 1) {
        otp.focusInput(index + 1);
      }
      return;
    }

    if (event.key === 'Backspace') {
      stopEvent(event);
      const targetIndex = Math.max(firstIndex, index - 1);
      const deleteIndex = slotValue === '' ? targetIndex : index;
      setKeyboardValue(removeOTPCharacter(otp.value, deleteIndex), targetIndex);
    }
  }

  const componentState = $derived<OTPFieldInputState>({
    ...otp.state,
    filled: slotValue !== '',
    index,
    slotValue,
  });

  const renderProps = $derived([
    {
      id: otp.getInputId(index),
      value: composingValue ?? slotValue,
      type: otp.mask ? 'password' : 'text',
      inputmode: otp.inputMode,
      autocomplete: index === 0 ? (otp.autoComplete as any) : 'off',
      autocorrect: 'off',
      spellcheck: false,
      enterkeyhint: (index === otp.length - 1 ? 'done' : 'next') as any,
      maxlength: index === 0 ? otp.length : undefined,
      tabindex: otp.activeIndex === index ? 0 : -1,
      disabled: otp.disabled,
      form: otp.form,
      pattern: otp.pattern,
      readonly: otp.readOnly,
      required: otp.required,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-invalid': !otp.disabled && otp.invalid ? 'true' : undefined,
      onmousedown,
      oninput: (e: Event) => handleValueEvent(e, 'input'),
      onchange: (e: Event) => handleValueEvent(e, 'change'),
      onpaste,
      onkeydown,
      oncompositionstart,
      oncompositionend,
      onfocus,
      onblur,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="input"
  {render}
  state={componentState}
  stateAttributesMapping={otpInputStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={inputAttachment}
  props={renderProps}
/>
