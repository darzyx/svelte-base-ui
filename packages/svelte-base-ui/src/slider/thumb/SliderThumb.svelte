<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import PrehydrationScript from '../../internals/PrehydrationScript.svelte';
  import { mergePropsN } from '../../merge-props/index.js';
  import { createFormatLocale } from '../../utils/createFormatLocale.svelte.js';
  import { ownerWindow } from '../../utils/owner.js';
  import { serializeStyle } from '../../utils/style.js';
  import { visuallyHidden } from '../../utils/visuallyHidden.js';
  import { contains, matchesFocusVisible } from '../../floating/utils/element.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    createSetFieldFocused,
    useFieldRootContext,
  } from '../../internals/field-root-context/index.js';
  import { createLabelableId } from '../../internals/labelable-provider/index.js';
  import type { StyleProperties } from '../../types/index.js';
  import { sliderStateAttributesMapping, useSliderRootContext } from '../SliderContext.svelte.js';
  import {
    formatSliderNumber,
    getMidpoint,
    getNewValue,
    getSliderValue,
    roundValueToStep,
    valueToPercent,
  } from '../utils.js';
  import { sliderThumbPrehydrationScript } from './prehydrationScript.js';
  import type { SliderThumbProps, SliderThumbState } from '../types.js';

  const COMPOSITE_KEYS = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
  ]);
  const ALL_KEYS = new Set([...COMPOSITE_KEYS, 'PageUp', 'PageDown']);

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
  let updateRegisteredInputId: ((inputId: string | undefined) => void) | null = null;
  const range = $derived(slider.values.length > 1);
  const index = $derived(!range ? 0 : (indexProp ?? getRegisteredIndex?.() ?? initialThumbIndex));
  const last = $derived(index === slider.values.length - 1);
  const disabled = $derived(slider.disabled || disabledProp);
  const inputId = $derived(range ? defaultInputId : labelableId());

  // Resolved here rather than in Root, since this part can hydrate independently.
  const formatLocale = createFormatLocale(() => slider.locale);

  const thumbValue = $derived<number | undefined>(slider.values[index]);
  const percent = $derived(
    thumbValue !== undefined ? valueToPercent(thumbValue, slider.min, slider.max) : NaN,
  );
  const formattedValue = $derived(
    formatSliderNumber(thumbValue, formatLocale.current, slider.format),
  );
  const ariaValueText = $derived(
    getAriaValueText && thumbValue !== undefined
      ? getAriaValueText(formattedValue, thumbValue, index)
      : (ariaValueTextProp ??
          getDefaultAriaValueText(slider.values, index, slider.format, formatLocale.current)),
  );
  const ariaLabel = $derived(getAriaLabel ? getAriaLabel(index) : ariaLabelProp);

  let thumbEl = $state.raw<HTMLElement | null>(null);
  let inputEl = $state.raw<HTMLInputElement | null>(null);
  let positionPercent = $state<number | undefined>(undefined);
  let restoringFocusVisible = false;

  const setFocused = createSetFieldFocused(
    () => disabled,
    () => inputEl,
  );

  // The last position and indicator edge applied, including updates that haven't rendered yet.
  let appliedInset: [number | undefined, number] = [undefined, -1];

  function computeInsetPosition(sync = false): void {
    const control = slider.controlElement;
    const thumb = thumbEl;
    if (!control || !thumb) return;

    const thumbRect = thumb.getBoundingClientRect();
    const controlRect = control.getBoundingClientRect();
    const side = slider.orientation === 'vertical' ? 'height' : 'width';

    // A hidden control measures 0, so keep the last position until it can be measured again.
    if (!controlRect[side]) {
      return;
    }

    const controlSize = controlRect[side] - thumbRect[side];
    const thumbOffsetFromControlEdge = thumbRect[side] / 2 + (controlSize * percent) / 100;
    const nextPositionPercent = (thumbOffsetFromControlEdge / controlRect[side]) * 100;
    // `min === max` has no valid position, which hides the thumb.
    const nextInsetPosition = Number.isFinite(nextPositionPercent)
      ? nextPositionPercent
      : undefined;

    // The indicator edge this thumb drives: 0 = start, 1 = end, -1 = none.
    let indicatorEdge = -1;
    if (index === 0) {
      indicatorEdge = 0;
    } else if (last) {
      indicatorEdge = 1;
    }

    const [appliedPosition, appliedEdge] = appliedInset;
    if (nextInsetPosition === appliedPosition && indicatorEdge === appliedEdge) {
      return;
    }

    appliedInset = [nextInsetPosition, indicatorEdge];

    const update = () => {
      positionPercent = nextInsetPosition;

      if (indicatorEdge === 0) {
        slider.setIndicatorPosition((prev) => [nextInsetPosition, prev[1]]);
      } else if (indicatorEdge === 1) {
        slider.setIndicatorPosition((prev) => [prev[0], nextInsetPosition]);
      }
    };

    if (sync) {
      flushSync(update);
    } else {
      update();
    }
  }

  $effect.pre(() => {
    void percent;
    void slider.orientation;
    void index;
    void last;
    if (!slider.inset) {
      appliedInset = [undefined, -1];
      positionPercent = undefined;
      return;
    }
    untrack(() => computeInsetPosition());
  });

  $effect(() => {
    if (!slider.inset) return undefined;
    const control = slider.controlElement;
    const thumb = thumbEl;
    if (!control || !thumb) return undefined;

    let resizeObserver: ResizeObserver | undefined;
    let cancelled = false;

    queueMicrotask(() => {
      const currentControl = slider.controlElement;
      const currentThumb = thumbEl;
      if (cancelled || !currentControl || !currentThumb) {
        return;
      }

      const ResizeObserverCtor = ownerWindow(currentControl).ResizeObserver;
      if (typeof ResizeObserverCtor === 'function') {
        // Observer callbacks run before paint; flush so a resize never paints a stale position.
        resizeObserver = new ResizeObserverCtor(() => computeInsetPosition(true));
        resizeObserver.observe(currentControl);
        resizeObserver.observe(currentThumb);
      }

      // Still before the first paint, so flush to avoid a frame with the thumb hidden.
      // The observer exists first, so an unmount during this flush disconnects it.
      computeInsetPosition(true);
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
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

  $effect.pre(() => {
    const currentInputId = inputId;
    updateRegisteredInputId?.(currentInputId);
  });

  // When a custom `render` snippet is used, Svelte's <Render> does not render
  // SliderThumb's default children, so we mount the nested <input> alongside
  // and move it into the rendered thumb element post-hydration.
  $effect(() => {
    if (!render || !thumbEl || !inputEl) return;
    const target = thumbEl;
    const input = inputEl;
    if (input.parentElement !== target) {
      target.appendChild(input);
    }
    return () => {
      if (input.parentElement === target) {
        input.remove();
      }
    };
  });

  const thumbAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      thumbEl = node;
    });
    const reg = slider.registerThumb(
      node,
      untrack(() => indexProp),
      untrack(() => inputId),
    );
    untrack(() => {
      getRegisteredIndex = reg.getIndex;
      updateRegisteredInputId = reg.updateInputId;
    });
    return () => {
      reg.unregister();
      untrack(() => {
        getRegisteredIndex = null;
        updateRegisteredInputId = null;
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
      if (index === 0 || field.validation.inputRef.current === null) {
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
    if (!ALL_KEYS.has(event.key)) return;

    if (COMPOSITE_KEYS.has(event.key)) {
      event.stopPropagation();
    }

    const isRtl = direction.current === 'rtl';
    let newValue: number | null = null;
    let dir = 0;
    let increment = event.shiftKey ? slider.largeStep : slider.step;
    const currentThumbVal = thumbValue;
    const roundedValue =
      currentThumbVal !== undefined
        ? roundValueToStep(currentThumbVal, slider.step, slider.min)
        : NaN;

    switch (event.key) {
      case 'ArrowUp':
        dir = 1;
        break;
      case 'ArrowRight':
        dir = isRtl ? -1 : 1;
        break;
      case 'ArrowDown':
        dir = -1;
        break;
      case 'ArrowLeft':
        dir = isRtl ? 1 : -1;
        break;
      case 'PageUp':
        increment = slider.largeStep;
        dir = 1;
        break;
      case 'PageDown':
        increment = slider.largeStep;
        dir = -1;
        break;
      case 'End': {
        const nextNeighbor = slider.values[index + 1];
        newValue =
          range && nextNeighbor !== undefined && Number.isFinite(nextNeighbor)
            ? nextNeighbor - slider.step * slider.minStepsBetweenValues
            : slider.max;
        break;
      }
      case 'Home': {
        const prevNeighbor = slider.values[index - 1];
        newValue =
          range && prevNeighbor !== undefined && Number.isFinite(prevNeighbor)
            ? prevNeighbor + slider.step * slider.minStepsBetweenValues
            : slider.min;
        break;
      }
      default:
        break;
    }

    if (dir !== 0) {
      newValue = getNewValue(roundedValue, increment, dir, slider.min, slider.max);
    }

    if (newValue !== null) {
      const input = event.currentTarget as HTMLInputElement;

      if (!matchesFocusVisible(input)) {
        restoringFocusVisible = true;
        input.blur();
        input.focus({
          preventScroll: true,
          focusVisible: true,
        } as Parameters<HTMLElement['focus']>[0]);
      }

      slider.handleInputChange(newValue, index, event, true);
      event.preventDefault();
    }
  }

  function handleInputChangeEvent(event: Event): void {
    if (disabled) return;
    const input = event.currentTarget as HTMLInputElement;
    const parsed = Number.isNaN(input.valueAsNumber) ? Number(input.value) : input.valueAsNumber;
    if (!Number.isNaN(parsed)) {
      slider.handleInputChange(parsed, index, event, false);
    }
    const synced = slider.values[index] ?? thumbValue;
    input.value = synced !== undefined ? String(synced) : '';
  }

  function handleInputFocus(event: FocusEvent): void {
    const isRestoring = restoringFocusVisible;
    restoringFocusVisible = false;
    slider.setActive(index);
    setFocused(true);

    if (isRestoring) {
      event.stopPropagation();
    }
  }

  function handleInputBlur(event: FocusEvent): void {
    if (restoringFocusVisible) {
      event.stopPropagation();
      return;
    }

    slider.setActive(-1);

    const related = event.relatedTarget as Element | null;
    if (related && slider.thumbElements.some((t) => contains(t, related))) {
      return;
    }

    field.setTouched(true);
    setFocused(false);

    if (field.validationMode === 'onBlur' && thumbValue !== undefined) {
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
  }

  function handleFocusProp(event: FocusEvent): void {
    if (restoringFocusVisible) {
      return;
    }
    (onFocusProp as ((e: FocusEvent) => void) | undefined)?.(event);
  }

  function handleBlurProp(event: FocusEvent): void {
    if (restoringFocusVisible) {
      return;
    }
    (onBlurProp as ((e: FocusEvent) => void) | undefined)?.(event);
  }

  function handleThumbPointerDown(event: PointerEvent): void {
    if (disabled) return;
    const el = event.currentTarget as HTMLElement;
    const vertical = slider.orientation === 'vertical';
    const midpoint = getMidpoint(el, vertical);
    slider.pressedThumbIndexRef.current = index;
    slider.pressedThumbCenterOffsetRef.current =
      (vertical ? event.clientY : event.clientX) - midpoint;
  }

  const safeLastUsedThumbIndex = $derived(
    slider.lastUsedThumbIndex >= 0 && slider.lastUsedThumbIndex < slider.values.length
      ? slider.lastUsedThumbIndex
      : -1,
  );

  const thumbStyle = $derived.by<StyleProperties>(() => {
    const vertical = slider.orientation === 'vertical';
    const rtl = direction.current === 'rtl';
    const isInset = slider.inset;

    if (!isInset && !Number.isFinite(percent)) {
      return { ...visuallyHidden };
    }

    let zIndex: number | undefined;
    if (range) {
      if (slider.activeThumbIndex === index) {
        zIndex = 2;
      } else if (safeLastUsedThumbIndex === index) {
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
      translate: `${tx} ${ty}`,
      zIndex,
      ...(isInset && {
        '--position': `${positionPercent ?? 0}%`,
        visibility: positionPercent === undefined ? 'hidden' : undefined,
      }),
    };
  });

  const cssWritingMode = $derived(
    slider.orientation === 'vertical'
      ? direction.current === 'rtl'
        ? 'vertical-rl'
        : 'vertical-lr'
      : undefined,
  );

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
        value: thumbValue ?? '',
        disabled,
        tabindex: tabIndexProp,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledByProp ?? (ariaLabel == null ? slider.labelId : undefined),
        'aria-describedby': ariaDescribedByProp,
        'aria-orientation': slider.orientation,
        'aria-valuenow': thumbValue,
        'aria-valuetext': ariaValueText,
        onkeydown: handleKeyDown,
        onchange: handleInputChangeEvent,
        onfocus: handleInputFocus,
        onblur: handleInputBlur,
        style: serializeStyle({
          ...visuallyHidden,
          // So that VoiceOver's focus indicator matches the thumb's position and dimensions
          top: 0,
          width: '100%',
          height: '100%',
          writingMode: cssWritingMode,
        }),
      },
      (props) => field.validation.getValidationProps(disabled, props),
      {
        ...(onFocusProp ? { onfocus: handleFocusProp } : undefined),
        ...(onBlurProp ? { onblur: handleBlurProp } : undefined),
        ...(onKeyDownProp ? { onkeydown: onKeyDownProp } : undefined),
      },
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
{#if render}
  <input {@attach inputAttachment} {...mergedInputProps} />
  {#if slider.inset && last && slider.renderBeforeHydration}
    <PrehydrationScript script={sliderThumbPrehydrationScript} />
  {/if}
{/if}
