<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import { clamp } from '../../utils/clamp.js';
  import { ownerDocument } from '../../utils/owner.js';
  import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { activeElement, contains } from '../../floating/utils/element.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { useDirection } from '../../direction-provider/index.js';
  import {
    sliderStateAttributesMapping,
    useSliderRootContext,
  } from '../SliderContext.svelte.js';
  import {
    findClosestThumbIndex,
    resolveThumbCollision,
    roundValueToStep,
  } from '../utils.js';
  import type { SliderControlProps } from '../types.js';

  let {
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: SliderControlProps = $props();

  const slider = useSliderRootContext();
  const direction = useDirection();
  const focusFrame = AnimationFrame.create();

  let controlEl = $state.raw<HTMLElement | null>(null);
  let activePointerId: number | null = null;
  let lastDragValue: number | number[] | null = null;
  let dragChanged = false;

  $effect(() => () => {
    focusFrame.cancel();
  });

  function getPointerValue(event: PointerEvent, thumbIndexForOffset?: number): number | null {
    const el = controlEl;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const vertical = slider.orientation === 'vertical';
    const isRtl = direction.current === 'rtl';

    const centerOffset = slider.pressedThumbCenterOffset ?? 0;
    const clientCoord = vertical ? event.clientY - centerOffset : event.clientX - centerOffset;

    let thumbSize = 0;
    if (slider.inset) {
      const thumbEl =
        slider.thumbElements[thumbIndexForOffset ?? slider.pressedThumbIndex] ??
        slider.thumbElements[0];
      if (thumbEl) {
        const thumbRect = thumbEl.getBoundingClientRect();
        thumbSize = vertical ? thumbRect.height : thumbRect.width;
      }
    }

    let percent: number;
    if (vertical) {
      const travel = rect.height - thumbSize;
      if (travel <= 0) return null;
      percent = (rect.bottom - thumbSize / 2 - clientCoord) / travel;
    } else {
      const travel = rect.width - thumbSize;
      if (travel <= 0) return null;
      percent = isRtl
        ? (rect.right - thumbSize / 2 - clientCoord) / travel
        : (clientCoord - (rect.left + thumbSize / 2)) / travel;
    }

    const clampedPercent = clamp(percent, 0, 1);
    const raw = slider.min + clampedPercent * (slider.max - slider.min);
    return clamp(roundValueToStep(raw, slider.step, slider.min), slider.min, slider.max);
  }

  function onpointerdown(event: PointerEvent): void {
    if (slider.disabled || event.button !== 0 || event.defaultPrevented) {
      return;
    }

    const target = event.target as HTMLElement | null;
    const candidateThumb = target?.closest<HTMLElement>('[data-index]') ?? null;
    const thumbEl =
      candidateThumb && slider.thumbElements.includes(candidateThumb) ? candidateThumb : null;
    if (thumbEl?.hasAttribute('data-disabled')) {
      slider.setPressedState(-1, null, null);
      return;
    }

    const pressedOnAnyThumb = slider.pressedThumbCenterOffset != null;
    const initialValues = slider.values.slice();
    const preliminaryVal = getPointerValue(event);
    if (preliminaryVal === null && !pressedOnAnyThumb) {
      return;
    }

    const clickedIndex =
      thumbEl?.dataset.index != null
        ? Number(thumbEl.dataset.index)
        : findClosestThumbIndex(slider.values, preliminaryVal ?? slider.min);

    const el = controlEl;
    if (el && typeof el.setPointerCapture === 'function') {
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors in synthetic events
      }
    }

    activePointerId = event.pointerId;
    dragChanged = false;

    slider.setPressedState(clickedIndex, slider.pressedThumbCenterOffset, initialValues);
    slider.setActive(clickedIndex);
    slider.setDragging(true);

    const activeEl = activeElement(ownerDocument(el));
    const pressedOnFocusedThumb = contains(slider.thumbElements[clickedIndex] ?? null, activeEl);
    if (pressedOnFocusedThumb) {
      event.preventDefault();
    } else {
      focusFrame.request(() => {
        slider.focusThumb(clickedIndex);
      });
    }

    if (!pressedOnAnyThumb && preliminaryVal !== null) {
      const resolved = resolveThumbCollision(
        slider.thumbCollisionBehavior,
        slider.values,
        slider.values,
        initialValues,
        clickedIndex,
        preliminaryVal,
        slider.min,
        slider.max,
        slider.step,
        slider.minStepsBetweenValues,
        slider.isArrayValue,
      );

      const applied = slider.setValue(
        resolved.value,
        createChangeEventDetails(REASONS.trackPress, event, undefined, {
          activeThumbIndex: resolved.thumbIndex,
        }),
      );

      if (applied) {
        dragChanged = true;
        lastDragValue = resolved.value;
        if (resolved.didSwap) {
          slider.setPressedState(resolved.thumbIndex, slider.pressedThumbCenterOffset, initialValues);
          slider.setActive(resolved.thumbIndex);
          focusFrame.request(() => {
            slider.focusThumb(resolved.thumbIndex);
          });
        }
      }
    }
    slider.markTouched();
  }

  function onpointermove(event: PointerEvent): void {
    if (slider.disabled || activePointerId !== event.pointerId || !slider.dragging) {
      return;
    }

    const nextVal = getPointerValue(event, slider.pressedThumbIndex);
    if (nextVal === null) {
      return;
    }

    const resolved = resolveThumbCollision(
      slider.thumbCollisionBehavior,
      slider.values,
      slider.values,
      slider.pressedValues,
      slider.pressedThumbIndex,
      nextVal,
      slider.min,
      slider.max,
      slider.step,
      slider.minStepsBetweenValues,
      slider.isArrayValue,
    );

    const applied = slider.setValue(
      resolved.value,
      createChangeEventDetails(REASONS.drag, event, undefined, {
        activeThumbIndex: resolved.thumbIndex,
      }),
    );

    if (applied) {
      dragChanged = true;
      lastDragValue = resolved.value;
      if (resolved.didSwap) {
        slider.setPressedState(
          resolved.thumbIndex,
          slider.pressedThumbCenterOffset,
          slider.pressedValues,
        );
        slider.setActive(resolved.thumbIndex);
        slider.focusThumb(resolved.thumbIndex);
      }
    }
  }

  function finishPointer(event: PointerEvent): void {
    if (activePointerId !== event.pointerId) {
      return;
    }
    activePointerId = null;
    const el = controlEl;
    if (el && typeof el.releasePointerCapture === 'function') {
      try {
        if (el.hasPointerCapture?.(event.pointerId)) {
          el.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore
      }
    }

    const committedValue = lastDragValue;
    const didChange = dragChanged;
    lastDragValue = null;
    dragChanged = false;

    slider.setDragging(false);
    slider.setActive(-1);
    slider.setPressedState(-1, null, null);

    if (didChange && committedValue !== null) {
      slider.commitValue(
        committedValue,
        createGenericEventDetails(slider.lastChangeReason, event),
      );
    }
  }

  const controlAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      controlEl = node;
      slider.setControlElement(node);
    });
    return () => {
      untrack(() => {
        if (controlEl === node) {
          controlEl = null;
          slider.setControlElement(null);
        }
      });
    };
  };

  const renderProps = $derived([
    {
      'data-base-ui-slider-control': slider.renderBeforeHydration ? '' : undefined,
      onpointerdown,
      onpointermove,
      onpointerup: finishPointer,
      onpointercancel: finishPointer,
      style: {
        touchAction: slider.orientation === 'vertical' ? 'pan-x' : 'pan-y',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      },
    },
    restProps,
  ]);
</script>

<Render
  defaultTagName="div"
  {render}
  state={slider.state}
  stateAttributesMapping={sliderStateAttributesMapping}
  class={classProp}
  style={styleProp}
  bind:ref
  attachment={controlAttachment}
  props={renderProps}
>
  {@render children?.()}
</Render>
