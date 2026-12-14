<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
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
  let composingValue = $state<string | null>(null);

  const index = $derived(getRegisteredIndex?.() ?? initialRenderIndex);
  const chars = $derived(Array.from(otp.value));
  const slotValue = $derived(chars[index] ?? '');
  const ariaLabel = $derived(index === 0 ? undefined : externalAriaLabel);
  const inheritedLabel = $derived(externalAriaLabelledBy ?? otp.inputAriaLabelledBy);
  const ariaLabelledBy = $derived(ariaLabel == null ? inheritedLabel : undefined);

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const reg = otp.registerInput(node as HTMLInputElement);
    untrack(() => {
      getRegisteredIndex = reg.getIndex;
    });
    return () => {
      reg.unregister();
      untrack(() => {
        getRegisteredIndex = null;
      });
    };
  };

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
        } else {
          target.value = slotValue;
          target.select();
        }
      }
      return;
    }

    const nextChars = Array.from(nextDigits);
    const committed = otp.setValue(
      replaceOTPValue(
        otp.value,
        index,
        nextDigits,
        otp.length,
        otp.validationType,
        otp.normalizeValue,
      ),
      createChangeEventDetails(reason, event),
    );

    if (committed != null) {
      otp.queueFocusInput(Math.min(index + nextChars.length, otp.length - 1), committed);
    } else {
      target.value = slotValue;
    }
  }

  function oninput(event: Event): void {
    if (otp.disabled || otp.readOnly) return;
    const target = event.currentTarget as HTMLInputElement;
    if (composingValue !== null) {
      composingValue = target.value;
      return;
    }
    commitValue(target.value, REASONS.inputChange, event, target);
  }

  function onpaste(event: ClipboardEvent): void {
    if (otp.disabled || otp.readOnly) return;
    const pasted = event.clipboardData?.getData('text') ?? '';
    event.preventDefault();
    commitValue(pasted, REASONS.inputPaste, event, event.currentTarget as HTMLInputElement);
  }

  function onmousedown(event: MouseEvent): void {
    if (event.defaultPrevented || otp.disabled) return;
    event.preventDefault();
    otp.focusInput(index);
  }

  function oncompositionstart(): void {
    // Some Android keyboards report all text as always-composing, so Android keeps
    // committing through `oninput`.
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
    const isRtl = direction.current === 'rtl';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';

    if (event.key === prevKey) {
      event.preventDefault();
      otp.focusInput(index - 1);
      return;
    }
    if (event.key === nextKey) {
      event.preventDefault();
      if (index < otp.value.length) {
        otp.focusInput(index + 1);
      }
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      otp.focusInput(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      otp.focusInput(Math.min(otp.value.length, otp.length - 1));
      return;
    }
    if (otp.readOnly) return;

    if (event.key === 'Backspace') {
      event.preventDefault();
      if (slotValue !== '') {
        const committed = otp.setValue(
          removeOTPCharacter(otp.value, index),
          createChangeEventDetails(REASONS.keyboard, event),
        );
        if (committed != null) {
          otp.queueFocusInput(Math.max(0, index - 1), committed);
        }
      } else if (index > 0) {
        const committed = otp.setValue(
          removeOTPCharacter(otp.value, index - 1),
          createChangeEventDetails(REASONS.keyboard, event),
        );
        if (committed != null) {
          otp.queueFocusInput(index - 1, committed);
        } else {
          otp.focusInput(index - 1);
        }
      }
      return;
    }

    if (event.key === 'Delete') {
      event.preventDefault();
      if (slotValue !== '') {
        otp.setValue(
          removeOTPCharacter(otp.value, index),
          createChangeEventDetails(REASONS.keyboard, event),
        );
      }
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
      'aria-invalid': otp.invalid ? 'true' : undefined,
      onmousedown,
      oninput,
      onpaste,
      onkeydown,
      oncompositionstart,
      oncompositionend,
      onfocus: (e: FocusEvent) => otp.handleInputFocus(index, e),
      onblur: otp.handleInputBlur,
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
