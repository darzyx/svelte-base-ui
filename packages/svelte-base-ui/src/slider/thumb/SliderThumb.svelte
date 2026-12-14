<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHiddenInput } from '../../utils/visuallyHidden.js';
  import { useDirection } from '../../direction-provider/index.js';
  import type { StyleProperties } from '../../types/index.js';
  import {
    sliderStateAttributesMapping,
    useSliderRootContext,
  } from '../SliderContext.svelte.js';
  import { formatSliderNumber, roundValueToStep, valueToPercent } from '../utils.js';
  import type { SliderThumbProps, SliderThumbState } from '../types.js';

  let {
    index: indexProp,
    disabled: disabledProp = false,
    getAriaLabel,
    getAriaValueText,
    inputRef = $bindable<HTMLInputElement | null | undefined>(),
    tabIndex: tabIndexProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SliderThumbProps = $props();

  const slider = useSliderRootContext();
  const direction = useDirection();

  const initialThumbIndex = slider.assignThumbRenderIndex();
  let getRegisteredIndex = $state<(() => number) | null>(null);
  const index = $derived(indexProp ?? getRegisteredIndex?.() ?? initialThumbIndex);
  const disabled = $derived(slider.disabled || disabledProp);

  const thumbValue = $derived(slider.values[index] ?? slider.values[0] ?? slider.min);
  const percent = $derived(valueToPercent(thumbValue, slider.min, slider.max));
  const formattedValue = $derived(formatSliderNumber(thumbValue, slider.locale, slider.format));
  const ariaValueText = $derived(
    getAriaValueText
      ? getAriaValueText(formattedValue, thumbValue, index)
      : slider.format
        ? formattedValue
        : undefined,
  );
  const ariaLabel = $derived(getAriaLabel ? getAriaLabel(index) : undefined);

  let inputEl = $state.raw<HTMLInputElement | null>(null);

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
    const reg = slider.registerThumb(node, untrack(() => indexProp));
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

  const inputAttachment: Attachment<HTMLInputElement> = (node) => {
    untrack(() => {
      inputEl = node;
      inputRef = node;
    });
    return () => {
      untrack(() => {
        if (inputEl === node) {
          inputEl = null;
          inputRef = null;
        }
      });
    };
  };

  function handleKeyDown(event: KeyboardEvent): void {
    if (disabled) return;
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
        nextValue = isVertical ? thumbValue + stepAmount : thumbValue + (isRtl ? -stepAmount : stepAmount);
        break;
      case 'ArrowLeft':
        nextValue = isVertical ? thumbValue - stepAmount : thumbValue + (isRtl ? stepAmount : -stepAmount);
        break;
      case 'PageUp':
        nextValue = thumbValue + slider.largeStep;
        break;
      case 'PageDown':
        nextValue = thumbValue - slider.largeStep;
        break;
      case 'Home':
        nextValue = slider.min;
        break;
      case 'End':
        nextValue = slider.max;
        break;
      default:
        return;
    }

    event.preventDefault();
    const snapped = clamp(roundValueToStep(nextValue, slider.step, slider.min), slider.min, slider.max);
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

  const thumbStyle = $derived.by<StyleProperties>(() => {
    const vertical = slider.orientation === 'vertical';
    const isInset = slider.thumbAlignment !== 'center';

    if (vertical) {
      return {
        position: 'absolute',
        bottom: `${percent}%`,
        insetInlineStart: '50%',
        transform: isInset ? undefined : 'translate(-50%, 50%)',
        zIndex: slider.activeThumbIndex === index ? 1 : undefined,
      };
    }

    return {
      position: 'absolute',
      insetInlineStart: `${percent}%`,
      top: '50%',
      transform: isInset
        ? undefined
        : direction.current === 'rtl'
          ? 'translate(50%, -50%)'
          : 'translate(-50%, -50%)',
      zIndex: slider.activeThumbIndex === index ? 1 : undefined,
    };
  });

  const componentState = $derived<SliderThumbState>({
    ...slider.state,
    disabled,
    index,
  });

  const renderProps = $derived([
    {
      'data-index': index,
      style: thumbStyle,
      onfocus() {
        slider.setActive(index);
      },
      onblur() {
        if (slider.activeThumbIndex === index) {
          slider.setActive(-1);
        }
      },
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
  <input
    {@attach inputAttachment}
    type="range"
    id={index === 0 ? `${slider.id}-input` : `${slider.id}-input-${index}`}
    name={slider.name}
    form={slider.form}
    min={slider.min}
    max={slider.max}
    step={slider.step}
    value={thumbValue}
    {disabled}
    tabindex={tabIndexProp ?? (disabled ? -1 : 0)}
    aria-label={ariaLabel}
    aria-labelledby={!ariaLabel ? slider.labelId : undefined}
    aria-orientation={slider.orientation}
    aria-valuenow={thumbValue}
    aria-valuemin={slider.min}
    aria-valuemax={slider.max}
    aria-valuetext={ariaValueText}
    onkeydown={handleKeyDown}
    onchange={handleInputChangeEvent}
    oninput={handleInputChangeEvent}
    onfocus={() => slider.setActive(index)}
    onblur={() => {
      if (slider.activeThumbIndex === index) {
        slider.setActive(-1);
      }
    }}
    style={serializeStyle(visuallyHiddenInput)}
  />
</Render>
