<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { activeElement } from '../../floating/utils/element.js';
  import {
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import { formatNumber, parseNumber } from '../parse.js';
  import type { NumberFieldInputProps } from '../types.js';

  type NumberFormatOptionsWithRounding = Intl.NumberFormatOptions & {
    roundingIncrement?: number | undefined;
    roundingMode?: string | undefined;
    roundingPriority?: string | undefined;
  };

  function hasRoundingOptions(format?: NumberFormatOptionsWithRounding): boolean {
    return (
      format?.maximumFractionDigits != null ||
      format?.minimumFractionDigits != null ||
      format?.maximumSignificantDigits != null ||
      format?.minimumSignificantDigits != null ||
      format?.roundingIncrement != null ||
      format?.roundingMode != null ||
      format?.roundingPriority != null
    );
  }

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    ...restProps
  }: NumberFieldInputProps = $props();

  const nf = useNumberFieldContext();
  const field = useFieldRootContext();
  const labelable = useLabelableContext();

  let inputEl = $state.raw<HTMLInputElement | null>(null);
  const setFocused = createSetFieldFocused(
    () => nf.disabled,
    () => inputEl,
  );

  function getStepAmount(event: KeyboardEvent | WheelEvent): number {
    if (event.shiftKey) return nf.largeStep;
    if (event.altKey) return nf.smallStep;
    return nf.step;
  }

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
      const amount = getStepAmount(event);
      const direction: 1 | -1 = delta > 0 ? -1 : 1;
      nf.incrementValue(amount, {
        direction,
        reason: REASONS.wheel,
        event,
        commit: true,
      });
    }

    return addEventListener(el, 'wheel', handleWheel, { passive: false });
  });

  const inputAttachment: Attachment<HTMLElement> = (node) => {
    const input = node as HTMLInputElement;
    untrack(() => {
      inputEl = input;
      nf.setInputElement(input);
    });
    return () => {
      untrack(() => {
        if (inputEl === input) {
          inputEl = null;
          nf.setInputElement(null);
        }
      });
    };
  };

  function oninput(event: Event): void {
    if (nf.disabled || nf.readOnly || event.defaultPrevented) {
      return;
    }
    const target = event.currentTarget as HTMLInputElement;
    const raw = target.value;
    nf.allowInputSync = false;
    nf.setInputValue(raw);

    if (raw.trim() === '') {
      const res = nf.setValue(null, { reason: REASONS.inputClear, event });
      if (res.canceled) {
        nf.syncInputFromValue();
        target.value = nf.inputValue;
      }
      return;
    }

    const parsed = parseNumber(raw, nf.locale, nf.format);
    if (parsed !== null) {
      const res = nf.setValue(parsed, { reason: REASONS.inputChange, event });
      if (res.canceled) {
        // Only restore when onValueChange explicitly canceled the change;
        // never revert typed text that merely clamped to the current value (e.g. typing "15" when min=10).
        nf.syncInputFromValue();
        target.value = nf.inputValue;
      }
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (nf.disabled || nf.readOnly || event.defaultPrevented) {
      return;
    }

    const amount = getStepAmount(event);
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        nf.allowInputSync = true;
        nf.incrementValue(amount, {
          direction: 1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'ArrowDown':
        event.preventDefault();
        nf.allowInputSync = true;
        nf.incrementValue(amount, {
          direction: -1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'PageUp':
        event.preventDefault();
        nf.allowInputSync = true;
        nf.incrementValue(nf.largeStep, {
          direction: 1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'PageDown':
        event.preventDefault();
        nf.allowInputSync = true;
        nf.incrementValue(nf.largeStep, {
          direction: -1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'Home':
        if (nf.min !== undefined) {
          event.preventDefault();
          nf.allowInputSync = true;
          nf.setValue(nf.min, { reason: REASONS.keyboard, event, commit: true });
        }
        break;
      case 'End':
        if (nf.max !== undefined) {
          event.preventDefault();
          nf.allowInputSync = true;
          nf.setValue(nf.max, { reason: REASONS.keyboard, event, commit: true });
        }
        break;
      case 'Enter': {
        nf.allowInputSync = true;
        const parsed = parseNumber(nf.inputValue, nf.locale, nf.format);
        if (parsed !== null) {
          nf.setValue(parsed, { reason: REASONS.keyboard, event, commit: true });
        } else if (nf.inputValue.trim() === '') {
          nf.setValue(null, { reason: REASONS.inputClear, event, commit: true });
        }
        nf.syncInputFromValue();
        break;
      }
      default:
        break;
    }
  }

  function onfocus(): void {
    setFocused(true);
  }

  function onblur(event: FocusEvent): void {
    setFocused(false);
    nf.markTouched();

    const hadManualInput = !nf.allowInputSync;
    const hadPendingCommit = nf.hasPendingCommit;
    nf.allowInputSync = true;

    const trimmed = nf.inputValue.trim();
    if (trimmed === '') {
      if (nf.value !== null || hadManualInput || hadPendingCommit) {
        const res = nf.setValue(null, { reason: REASONS.inputBlur, event, commit: false });
        if (!res.canceled && (hadManualInput || res.applied || hadPendingCommit)) {
          nf.commitCurrentValue(REASONS.inputBlur, event);
        }
      }
      if (field.validationMode === 'onBlur') {
        field.validation.commit(nf.value);
      }
      nf.syncInputFromValue();
      return;
    }

    const parsed = parseNumber(trimmed, nf.locale, nf.format);
    if (parsed === null) {
      nf.syncInputFromValue();
      if (field.validationMode === 'onBlur') {
        field.validation.commit(nf.value);
      }
      return;
    }

    const formatHasRounding = hasRoundingOptions(nf.format as NumberFormatOptionsWithRounding);
    // If the user did not manually edit and format has no explicit rounding options,
    // keep the authoritative numeric value verbatim (do not re-parse rounded display text).
    const committed = !hadManualInput && !formatHasRounding ? nf.value : parsed;
    const shouldUpdateValue = nf.value !== committed;
    const shouldCommit = hadManualInput || shouldUpdateValue || hadPendingCommit;

    if (shouldUpdateValue) {
      const res = nf.setValue(committed, { reason: REASONS.inputBlur, event, commit: false });
      if (res.canceled) {
        return;
      }
    }

    if (field.validationMode === 'onBlur') {
      field.validation.commit(nf.value);
    }

    if (shouldCommit) {
      nf.commitCurrentValue(REASONS.inputBlur, event);
    }

    const canonicalText = formatNumber(nf.value, nf.locale, nf.format);
    if (nf.inputValue !== canonicalText) {
      nf.setInputValue(canonicalText);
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
      'aria-invalid': field.invalid ? 'true' : undefined,
      oninput,
      onkeydown,
      onfocus,
      onblur,
    },
    labelable.getDescriptionProps({}),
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
