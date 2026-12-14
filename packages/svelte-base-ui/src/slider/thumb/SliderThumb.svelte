<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import PrehydrationScript from '../../internals/PrehydrationScript.svelte';
  import { mergePropsN } from '../../merge-props/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { contains } from '../../floating/utils/element.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import type { StyleProperties } from '../../types/index.js';
  import {
    sliderStateAttributesMapping,
    useSliderRootContext,
  } from '../SliderContext.svelte.js';
  import {
    formatSliderNumber,
    getSliderValue,
    roundValueToStep,
    valueToPercent,
  } from '../utils.js';
  import { sliderThumbPrehydrationScript } from './prehydrationScript.js';
  import type { SliderThumbProps, SliderThumbState } from '../types.js';

  function getDefaultAriaValueText(
    values: readonly number[],
    index: number,
    format: Intl.NumberFormatOptions | undefined,
    locale: Intl.LocalesArgument | undefined,
  ): string | undefined {
    if (index < 0) return undefined;
    const val = values[index];
    if (val === undefined) return undefined;
    if (values.length === 2) {
      return `${formatSliderNumber(val, locale, format)} ${index === 0 ? 'start' : 'end'} range`;
    }
    return format ? formatSliderNumber(val, locale, format) : undefined;
  }

  let {
    id: idProp,
    index: indexProp,
    disabled: disabledProp = false,
    'aria-describedby': ariaDescribedByProp,
    'aria-label': ariaLabelProp,
    'aria-labelledby': ariaLabelledByProp,
    'aria-valuetext': ariaValueTextProp,
    getAriaLabel,
    getAriaValueText,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    tabIndex: tabIndexProp,
    onfocus: onFocusProp,
    onblur: onBlurProp,
    onkeydown: onKeyDownProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SliderThumbProps = $props();

  const generatedId = $props.id();
  const defaultInputId = `${generatedId}-input`;
  const id = $derived(idProp ?? generatedId);
  const labelableId = createLabelableId({ defaultId: defaultInputId });

  const slider = useSliderRootContext();
  const field = useFieldRootContext();
  const direction = useDirection();

  const initialThumbIndex = slider.assignThumbRenderIndex();
  let getRegisteredIndex = $state<(() => number) | null>(null);
  const range = $derived(slider.values.length > 1);
  const index = $derived(!range ? 0 : (indexProp ?? getRegisteredIndex?.() ?? initialThumbIndex));
  const last = $derived(index === slider.values.length - 1);
  const disabled = $derived(slider.disabled || disabledProp);
  const inputId = $derived(range ? defaultInputId : labelableId());

  const thumbValue = $derived(slider.values[index] ?? slider.values[0] ?? slider.min);
  const percent = $derived(valueToPercent(thumbValue, slider.min, slider.max));
  const formattedValue = $derived(formatSliderNumber(thumbValue, slider.locale, slider.format));
  const ariaValueText = $derived(
    getAriaValueText
      ? getAriaValueText(formattedValue, thumbValue, index)
      : (ariaValueTextProp ??
          getDefaultAriaValueText(slider.values, index, slider.format, slider.locale)),
  );
  const ariaLabel = $derived(getAriaLabel ? getAriaLabel(index) : ariaLabelProp);

  let thumbEl = $state.raw<HTMLElement | null>(null);
  let inputEl = $state.raw<HTMLInputElement | null>(null);
  let positionPercent = $state<number | undefined>(undefined);

  const setFocused = createSetFieldFocused(
    () => disabled,
    () => inputEl,
  );

  function computeInsetPosition(): void {
    const control = slider.controlElement;
    const thumb = thumbEl;
    if (!control || !thumb) return;

    const thumbRect = thumb.getBoundingClientRect();
    const controlRect = control.getBoundingClientRect();
    const side = slider.orientation === 'vertical' ? 'height' : 'width';
    if (controlRect[side] <= 0) return;

    const controlSize = controlRect[side] - thumbRect[side];
    const thumbOffsetFromControlEdge = thumbRect[side] / 2 + (controlSize * percent) / 100;
    const nextPositionPercent = (thumbOffsetFromControlEdge / controlRect[side]) * 100;
    const nextInsetPosition = Number.isFinite(nextPositionPercent)
      ? nextPositionPercent
      : undefined;

    positionPercent = nextInsetPosition;

    if (index === 0) {
      slider.setIndicatorPosition((prev) => [nextInsetPosition, prev[1]]);
    } else if (last) {
      slider.setIndicatorPosition((prev) => [prev[0], nextInsetPosition]);
    }
  }

  $effect.pre(() => {
    void percent;
    void slider.orientation;
    if (!slider.inset) {
      positionPercent = undefined;
      return;
    }
    computeInsetPosition();
  });

  $effect(() => {
    if (!slider.inset) return undefined;
    const control = slider.controlElement;
    const thumb = thumbEl;
    if (!control || !thumb) return undefined;

    const ResizeObserverCtor = ownerWindow(control).ResizeObserver;
    if (typeof ResizeObserverCtor !== 'function') return undefined;

    const ro = new ResizeObserverCtor(() => computeInsetPosition());
    ro.observe(control);
    ro.observe(thumb);
    return () => ro.disconnect();
  });

  $effect.pre(() => {
    const idx = index;
    const el = inputEl;
    if (!el) return undefined;
    slider.registerThumbInput(idx, el);
    return () => {
      slider.registerThumbInput(idx, null);
    };
  });

  const thumbAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      thumbEl = node;
    });
    const reg = slider.registerThumb(node, untrack(() => indexProp));
    untrack(() => {
      getRegisteredIndex = reg.getIndex;
    });
    return () => {
      reg.unregister();
      untrack(() => {
        getRegisteredIndex = null;
        if (thumbEl === node) {
          thumbEl = null;
        }
      });
    };
  };

  const inputAttachment: Attachment<HTMLInputElement> = (node) => {
    untrack(() => {
      inputEl = node;
      inputRef = node;
      if (index === 0) {
        field.validation.inputRef.current = node;
      }
    });
    return () => {
      untrack(() => {
        if (inputEl === node) {
          inputEl = null;
          inputRef = null;
        }
        if (field.validation.inputRef.current === node) {
          field.validation.inputRef.current = null;
        }
      });
    };
  };

  function handleKeyDown(event: KeyboardEvent): void {
    if (disabled || event.defaultPrevented) return;
    const isRtl = direction.current === 'rtl';
    const isVertical = slider.orientation === 'vertical';
    const stepAmount = event.shiftKey ? slider.largeStep : slider.step;

    let nextValue: number;
    switch (event.key) {
      case 'ArrowUp':
        nextValue = thumbValue + stepAmount;
        break;
      case 'ArrowDown':
        nextValue = thumbValue - stepAmount;
        break;
      case 'ArrowRight':
        nextValue = isVertical
          ? thumbValue + stepAmount
          : thumbValue + (isRtl ? -stepAmount : stepAmount);
        break;
      case 'ArrowLeft':
        nextValue = isVertical
          ? thumbValue - stepAmount
          : thumbValue + (isRtl ? stepAmount : -stepAmount);
        break;
      case 'PageUp':
        nextValue = thumbValue + slider.largeStep;
        break;
      case 'PageDown':
        nextValue = thumbValue - slider.largeStep;
        break;
      case 'Home': {
        const prevNeighbor = slider.values[index - 1];
        nextValue =
          range && prevNeighbor !== undefined && Number.isFinite(prevNeighbor)
            ? prevNeighbor + slider.step * slider.minStepsBetweenValues
            : slider.min;
        break;
      }
      case 'End': {
        const nextNeighbor = slider.values[index + 1];
        nextValue =
          range && nextNeighbor !== undefined && Number.isFinite(nextNeighbor)
            ? nextNeighbor - slider.step * slider.minStepsBetweenValues
            : slider.max;
        break;
      }
      default:
        return;
    }

    event.preventDefault();
    event.stopPropagation();
    const snapped = clamp(
      roundValueToStep(nextValue, slider.step, slider.min),
      slider.min,
      slider.max,
    );
    slider.handleInputChange(snapped, index, event, true);
  }

  function handleInputChangeEvent(event: Event): void {
    if (disabled) return;
    const input = event.currentTarget as HTMLInputElement;
    const parsed = Number(input.value);
    if (!Number.isNaN(parsed)) {
      slider.handleInputChange(parsed, index, event, false);
    }
    // Keep DOM input synced if change was rejected/canceled
    input.value = String(slider.values[index] ?? thumbValue);
  }

  function handleInputFocus(event: FocusEvent): void {
    slider.setActive(index);
    setFocused(true);
    (onFocusProp as ((e: FocusEvent) => void) | undefined)?.(event);
  }

  function handleInputBlur(event: FocusEvent): void {
    if (slider.activeThumbIndex === index) {
      slider.setActive(-1);
    }
    const related = event.relatedTarget as Element | null;
    if (related && slider.thumbElements.some((t) => contains(t, related))) {
      (onBlurProp as ((e: FocusEvent) => void) | undefined)?.(event);
      return;
    }

    field.setTouched(true);
    setFocused(false);

    if (field.validationMode === 'onBlur') {
      field.validation.commit(
        getSliderValue(
          thumbValue,
          index,
          slider.min,
          slider.max,
          slider.isArrayValue,
          slider.values,
        ),
      );
    }
    (onBlurProp as ((e: FocusEvent) => void) | undefined)?.(event);
  }

  function handleThumbPointerDown(event: PointerEvent): void {
    if (disabled) return;
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const vertical = slider.orientation === 'vertical';
    const midpoint = vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
    const offset = (vertical ? event.clientY : event.clientX) - midpoint;
    slider.setPressedState(index, offset, slider.values.slice());
  }

  const thumbStyle = $derived.by<StyleProperties>(() => {
    const vertical = slider.orientation === 'vertical';
    const rtl = direction.current === 'rtl';
    const isInset = slider.inset;

    let zIndex: number | undefined;
    if (range) {
      if (slider.activeThumbIndex === index) {
        zIndex = 2;
      } else if (slider.lastUsedThumbIndex === index) {
        zIndex = 1;
      }
    } else if (slider.activeThumbIndex === index) {
      zIndex = 1;
    }

    const startEdge = vertical ? 'bottom' : 'insetInlineStart';
    const crossEdge = vertical ? 'left' : 'top';
    const tx = vertical || !rtl ? '-50%' : '50%';
    const ty = vertical ? '50%' : '-50%';

    return {
      position: 'absolute',
      [startEdge]: isInset ? 'var(--position)' : `${percent}%`,
      [crossEdge]: '50%',
      transform: `translate(${tx}, ${ty})`,
      zIndex,
      ...(isInset && {
        '--position': `${positionPercent ?? 0}%`,
        visibility: positionPercent === undefined ? 'hidden' : undefined,
      }),
    };
  });

  const mergedInputProps = $derived<Record<string, any>>(
    mergePropsN<Record<string, any>>([
      {
        type: 'range',
        id: inputId,
        name: slider.name,
        form: slider.form,
        min: slider.min,
        max: slider.max,
        step: slider.step,
        value: thumbValue,
        disabled,
        tabindex: tabIndexProp ?? (disabled ? -1 : 0),
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledByProp ?? (ariaLabel == null ? slider.labelId : undefined),
        'aria-describedby': ariaDescribedByProp,
        'aria-orientation': slider.orientation,
        'aria-valuenow': thumbValue,
        'aria-valuemin': slider.min,
        'aria-valuemax': slider.max,
        'aria-valuetext': ariaValueText,
        onkeydown: handleKeyDown,
        onchange: handleInputChangeEvent,
        oninput: handleInputChangeEvent,
        onfocus: handleInputFocus,
        onblur: handleInputBlur,
        style: serializeStyle({
          ...visuallyHiddenInput,
          width: '100%',
          height: '100%',
        }),
      },
      (props) => field.validation.getValidationProps(disabled, props),
      onKeyDownProp ? { onkeydown: onKeyDownProp } : undefined,
    ]),
  );

  const componentState = $derived<SliderThumbState>({
    ...slider.state,
    disabled,
    index,
  });

  const renderProps = $derived([
    {
      id,
      'data-index': index,
      style: thumbStyle,
      onpointerdown: handleThumbPointerDown,
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={componentState}
  stateAttributesMapping={sliderStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={thumbAttachment}
  props={renderProps}
>
  {@render children?.()}
  <input {@attach inputAttachment} {...mergedInputProps} />
  {#if slider.inset && last && slider.renderBeforeHydration}
    <PrehydrationScript script={sliderThumbPrehydrationScript} />
  {/if}
</Render>
