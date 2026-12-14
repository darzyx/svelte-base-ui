<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useFieldRootContext } from '../../internals/field-root-context/index.js';
  import { useLabelableContext } from '../../internals/labelable-provider/index.js';
  import {
    numberFieldStateAttributesMapping,
    useNumberFieldContext,
  } from '../NumberFieldContext.svelte.js';
  import { parseNumber } from '../parse.js';
  import type { NumberFieldInputProps } from '../types.js';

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

  function getStepAmount(event: KeyboardEvent | WheelEvent): number {
    if (event.shiftKey) return nf.largeStep;
    if (event.altKey) return nf.smallStep;
    return nf.step;
  }

  function oninput(event: Event): void {
    if (nf.disabled || nf.readOnly) {
      return;
    }
    const target = event.currentTarget as HTMLInputElement;
    const raw = target.value;
    nf.setInputValue(raw);

    if (raw.trim() === '') {
      nf.setValue(null, { reason: REASONS.inputClear, event });
      target.value = nf.inputValue;
      return;
    }

    const parsed = parseNumber(raw, nf.locale, nf.format);
    if (parsed !== null) {
      const prev = nf.value;
      const accepted = nf.setValue(parsed, { reason: REASONS.inputChange, event });
      if (accepted) {
        // Preserve in-progress typing text (e.g. "1." or "1.0") until blur
        nf.setInputValue(raw);
      } else if (prev !== parsed) {
        // Rejected/canceled write: restore DOM input immediately
        nf.syncInputFromValue();
        target.value = nf.inputValue;
      }
    }
  }

  function onkeydown(event: KeyboardEvent): void {
    if (nf.disabled || nf.readOnly) {
      return;
    }

    const amount = getStepAmount(event);
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        nf.incrementValue(amount, {
          direction: 1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'ArrowDown':
        event.preventDefault();
        nf.incrementValue(amount, {
          direction: -1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'PageUp':
        event.preventDefault();
        nf.incrementValue(nf.largeStep, {
          direction: 1,
          reason: REASONS.keyboard,
          event,
          commit: true,
        });
        break;
      case 'PageDown':
        event.preventDefault();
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
          nf.setValue(nf.min, { reason: REASONS.keyboard, event, commit: true });
        }
        break;
      case 'End':
        if (nf.max !== undefined) {
          event.preventDefault();
          nf.setValue(nf.max, { reason: REASONS.keyboard, event, commit: true });
        }
        break;
      case 'Enter': {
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

  function onwheel(event: WheelEvent): void {
    if (
      !nf.allowWheelScrub ||
      nf.disabled ||
      nf.readOnly ||
      document.activeElement !== inputEl
    ) {
      return;
    }
    event.preventDefault();
    const amount = getStepAmount(event);
    const direction: 1 | -1 = event.deltaY < 0 ? 1 : -1;
    nf.incrementValue(amount, {
      direction,
      reason: REASONS.wheel,
      event,
      commit: true,
    });
  }

  function onfocus(): void {
    nf.setFocused(true);
  }

  function onblur(event: FocusEvent): void {
    nf.setFocused(false);
    nf.markTouched();

    const trimmed = nf.inputValue.trim();
    if (trimmed === '') {
      nf.setValue(null, { reason: REASONS.inputBlur, event, commit: true });
    } else {
      const parsed = parseNumber(trimmed, nf.locale, nf.format);
      if (parsed !== null) {
        const changed = nf.setValue(parsed, { reason: REASONS.inputBlur, event, commit: true });
        if (!changed) {
          nf.commitCurrentValue(REASONS.inputBlur, event);
        }
      }
    }
    nf.syncInputFromValue();

    if (field.validationMode === 'onBlur') {
      field.validation.commit(nf.value);
    }
  }

  const renderProps = $derived([
    {
      id: nf.id,
      type: 'text',
      role: 'textbox',
      inputmode: 'decimal' as const,
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: false,
      value: nf.inputValue,
      disabled: nf.disabled,
      readonly: nf.readOnly,
      required: nf.required,
      'aria-roledescription': 'Number field',
      'aria-valuemin': nf.min,
      'aria-valuemax': nf.max,
      'aria-valuenow': nf.value ?? undefined,
      'aria-invalid': field.invalid ? 'true' : undefined,
      oninput,
      onkeydown,
      onwheel,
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
