<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { isElement } from '@floating-ui/utils/dom';
  import { Render } from '../../use-render/index.js';
  import { addEventListener } from '../../utils/addEventListener.js';
  import { clamp } from '../../utils/clamp.js';
  import { ownerDocument, ownerWindow } from '../../utils/owner.js';
  import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
  import { activeElement, contains, getTarget } from '../../floating/utils/element.js';
  import {
    createChangeEventDetails,
    createGenericEventDetails,
  } from '../../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../../internals/reasons.js';
  import { isTouchLikePointerType } from '../../internals/usePressAndHold.svelte.js';
  import { useDirection } from '../../direction-provider/index.js';
  import { sliderStateAttributesMapping, useSliderRootContext } from '../SliderContext.svelte.js';
  import {
    getMidpoint,
    resolveThumbCollision,
    roundValueToStep,
    validateMinimumDistance,
  } from '../utils.js';
  import type { SliderControlProps } from '../types.js';

  const INTENTIONAL_DRAG_COUNT_THRESHOLD = 2;

  interface Coords {
    x: number;
    y: number;
  }

  interface FingerState {
    value: number | number[];
    thumbIndex: number;
    didSwap: boolean;
  }

  function getControlOffset(styles: CSSStyleDeclaration | null, vertical: boolean) {
    if (!styles) {
      return {
        start: 0,
        end: 0,
      };
    }

    function parseSize(value: string | null | undefined) {
      const parsed = value != null ? parseFloat(value) : 0;
      return Number.isNaN(parsed) ? 0 : parsed;
    }

    const start = !vertical ? 'InlineStart' : 'Top';
    const end = !vertical ? 'InlineEnd' : 'Bottom';

    return {
      start:
        parseSize(styles[`border${start}Width` as any]) +
        parseSize(styles[`padding${start}` as any]),
      end:
        parseSize(styles[`border${end}Width` as any]) + parseSize(styles[`padding${end}` as any]),
    };
  }

  function getFingerCoords(
    event: TouchEvent | PointerEvent,
    touchId: number | null,
  ): Coords | null {
    if (touchId != null && 'changedTouches' in event && event.changedTouches) {
      for (let i = 0; i < event.changedTouches.length; i += 1) {
        const touch = event.changedTouches[i];
        if (touch && touch.identifier === touchId) {
          return {
            x: touch.clientX,
            y: touch.clientY,
          };
        }
      }
      return null;
    }

    return {
      x: (event as PointerEvent).clientX,
      y: (event as PointerEvent).clientY,
    };
  }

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
  let stylesRef: CSSStyleDeclaration | null = null;
  let touchId: number | null = null;
  let moveCount = 0;
  let insetThumbOffset = 0;
  let currentInteractionValue: number | number[] | null = null;
  let pointerGesture = false;
  let pointerDownHadButtons = false;
  let latestValues: readonly number[] = untrack(() => slider.values);

  $effect.pre(() => {
    latestValues = slider.values;
  });

  function getThumbInput(el: Element | null | undefined): HTMLInputElement | null | undefined {
    return el?.querySelector<HTMLInputElement>('input[type="range"]');
  }

  function updatePressedThumb(nextIndex: number): void {
    slider.pressedThumbIndexRef.current = nextIndex;
    if (!slider.thumbElements[nextIndex]) {
      slider.pressedThumbCenterOffsetRef.current = null;
    }
  }

  function resetPressedThumb(): void {
    slider.pressedThumbIndexRef.current = -1;
    slider.pressedThumbCenterOffsetRef.current = null;
  }

  function isTargetDisabledThumb(target: EventTarget | null): boolean {
    if (!isElement(target)) {
      return false;
    }

    return slider.thumbElements.some((thumbEl) => {
      if (!isElement(thumbEl) || !contains(thumbEl, target)) {
        return false;
      }
      return getThumbInput(thumbEl)?.disabled === true;
    });
  }

  function getFingerState(fingerCoords: Coords): FingerState | null {
    const control = controlEl;
    const thumbIndex = slider.pressedThumbIndexRef.current;

    if (!control || thumbIndex < 0 || thumbIndex >= slider.values.length) {
      if (thumbIndex >= slider.values.length) {
        currentInteractionValue = null;
      }
      return null;
    }

    const vertical = slider.orientation === 'vertical';
    const range = slider.values.length > 1;
    const { width, height, bottom, left, right } = control.getBoundingClientRect();

    const controlOffset = getControlOffset(stylesRef, vertical);
    const currentInsetOffset = slider.inset ? insetThumbOffset : 0;
    const controlSize =
      (vertical ? height : width) -
      controlOffset.start -
      controlOffset.end -
      currentInsetOffset * 2;
    const thumbCenterOffset = slider.pressedThumbCenterOffsetRef.current ?? 0;
    const fingerX = fingerCoords.x - thumbCenterOffset;
    const fingerY = fingerCoords.y - thumbCenterOffset;

    const valueSize = vertical
      ? bottom - fingerY - controlOffset.end
      : (direction.current === 'rtl' ? right - fingerX : fingerX - left) - controlOffset.start;

    const valueRescaled = clamp((valueSize - currentInsetOffset) / controlSize, 0, 1);

    let newValue = (slider.max - slider.min) * valueRescaled + slider.min;
    newValue = roundValueToStep(newValue, slider.step, slider.min);
    newValue = clamp(newValue, slider.min, slider.max);

    if (!range) {
      return {
        value: slider.isArrayValue ? [newValue] : newValue,
        thumbIndex,
        didSwap: false,
      };
    }

    return resolveThumbCollision(
      slider.thumbCollisionBehavior,
      slider.values,
      latestValues,
      slider.pressedValuesRef.current,
      thumbIndex,
      newValue,
      slider.min,
      slider.max,
      slider.step,
      slider.minStepsBetweenValues,
    );
  }

  function startPressing(fingerCoords: Coords): void {
    const vertical = slider.orientation === 'vertical';
    const range = slider.values.length > 1;

    slider.pressedValuesRef.current = range ? slider.values.slice() : null;
    currentInteractionValue = null;
    latestValues = slider.values;
    insetThumbOffset = 0;

    const pressedThumbIndex = slider.pressedThumbIndexRef.current;
    let closestThumbIndex = pressedThumbIndex;

    if (pressedThumbIndex > -1 && pressedThumbIndex < slider.values.length) {
      if (slider.values[pressedThumbIndex] === slider.max) {
        let candidateIndex = pressedThumbIndex;

        while (candidateIndex > 0 && slider.values[candidateIndex - 1] === slider.max) {
          candidateIndex -= 1;
        }

        closestThumbIndex = candidateIndex;
      }
    } else {
      const axis = !vertical ? 'x' : 'y';
      let minDistance: number | undefined;

      closestThumbIndex = -1;

      for (let i = 0; i < slider.thumbElements.length; i += 1) {
        const thumbEl = slider.thumbElements[i];
        if (isElement(thumbEl) && !getThumbInput(thumbEl)?.disabled) {
          const midpoint = getMidpoint(thumbEl, vertical);
          const distance = Math.abs(fingerCoords[axis] - midpoint);

          if (minDistance === undefined || distance <= minDistance) {
            closestThumbIndex = i;
            minDistance = distance;
          }
        }
      }
    }

    if (closestThumbIndex > -1 && closestThumbIndex !== pressedThumbIndex) {
      updatePressedThumb(closestThumbIndex);
    }

    if (slider.inset) {
      const thumbEl = slider.thumbElements[closestThumbIndex];
      if (isElement(thumbEl)) {
        const thumbRect = thumbEl.getBoundingClientRect();
        const side = !vertical ? 'width' : 'height';
        insetThumbOffset = thumbRect[side] / 2;
      }
    }
  }

  function focusThumb(thumbIndex: number): void {
    const input =
      getThumbInput(slider.thumbElements[thumbIndex]) ?? slider.getThumbInput(thumbIndex);
    if (!input) {
      return;
    }

    input.focus({
      preventScroll: true,
      focusVisible: false,
    } as Parameters<HTMLElement['focus']>[0]);
  }

  function setValueFromPointer(
    finger: FingerState,
    reason: typeof REASONS.trackPress | typeof REASONS.drag,
    nativeEvent: TouchEvent | PointerEvent,
  ): boolean {
    const applied = slider.setValue(
      finger.value,
      createChangeEventDetails(reason, nativeEvent, undefined, {
        activeThumbIndex: finger.thumbIndex,
      }),
    );

    if (applied) {
      currentInteractionValue = finger.value;
      latestValues = Array.isArray(finger.value) ? finger.value : [finger.value];

      if (finger.didSwap) {
        updatePressedThumb(finger.thumbIndex);
        focusThumb(finger.thumbIndex);
      }
    }

    return applied;
  }

  function stopListening(): void {
    const doc = ownerDocument(controlEl);
    doc.removeEventListener('pointermove', handleTouchMove);
    doc.removeEventListener('pointerup', handleTouchEnd);
    doc.removeEventListener('pointercancel', handlePointerCancel);
    doc.removeEventListener('touchmove', handleTouchMove);
    doc.removeEventListener('touchend', handleTouchEnd);
    doc.removeEventListener('touchcancel', handleTouchEnd);
    touchId = null;
    slider.pressedValuesRef.current = null;
    currentInteractionValue = null;
    pointerGesture = false;
    pointerDownHadButtons = false;
  }

  function handleTouchMove(nativeEvent: TouchEvent | PointerEvent): void {
    const fingerCoords = getFingerCoords(nativeEvent, touchId);
    if (fingerCoords == null) {
      return;
    }

    moveCount += 1;

    // Cancel move in case some other element consumed a pointerup event and it was not fired.
    if (
      nativeEvent.type === 'pointermove' &&
      (nativeEvent as PointerEvent).buttons === 0 &&
      (pointerDownHadButtons || nativeEvent.isTrusted)
    ) {
      handleTouchEnd(nativeEvent);
      return;
    }

    const finger = getFingerState(fingerCoords);
    if (finger == null) {
      return;
    }

    if (validateMinimumDistance(finger.value, slider.step, slider.minStepsBetweenValues)) {
      if (!slider.dragging && moveCount > INTENTIONAL_DRAG_COUNT_THRESHOLD) {
        slider.setDragging(true);
      }

      setValueFromPointer(finger, REASONS.drag, nativeEvent);
    }
  }

  function handleTouchEnd(nativeEvent: TouchEvent | PointerEvent): void {
    if (getFingerCoords(nativeEvent, touchId) == null) {
      return;
    }

    slider.setActive(-1);
    slider.setDragging(false);

    slider.pressedThumbCenterOffsetRef.current = null;

    // If the value array shrank or grew mid-drag, the cached interaction value no longer
    // matches the current thumbs, so drop it to avoid committing a stale or malformed array.
    const interactionValue = currentInteractionValue;
    if (Array.isArray(interactionValue) && interactionValue.length !== slider.values.length) {
      currentInteractionValue = null;
    }

    if (currentInteractionValue != null) {
      const commitReason = slider.lastChangeReasonRef.current;
      slider.commitValue(
        currentInteractionValue,
        createGenericEventDetails(commitReason, nativeEvent),
      );
    }

    if (
      'pointerType' in nativeEvent &&
      controlEl &&
      typeof controlEl.hasPointerCapture === 'function'
    ) {
      try {
        if (controlEl.hasPointerCapture(nativeEvent.pointerId)) {
          controlEl.releasePointerCapture(nativeEvent.pointerId);
        }
      } catch {
        // Ignore synthetic capture release errors
      }
    }

    slider.pressedThumbIndexRef.current = -1;
    stopListening();
  }

  function handlePointerCancel(nativeEvent: PointerEvent): void {
    // The browser cancels a touch pointer once it starts panning, but the touch listeners keep
    // tracking the finger until `touchend` or `touchcancel`.
    if (touchId != null) {
      return;
    }

    handleTouchEnd(nativeEvent);
  }

  function handleTouchStart(nativeEvent: TouchEvent): void {
    const startedByPointer = pointerGesture;
    pointerGesture = false;

    if (slider.disabled) {
      return;
    }

    if (isTargetDisabledThumb(getTarget(nativeEvent))) {
      resetPressedThumb();
      return;
    }

    const touch = nativeEvent.changedTouches[0];
    if (touch == null) {
      return;
    }

    touchId = touch.identifier;

    if (!startedByPointer) {
      const fingerCoords = { x: touch.clientX, y: touch.clientY };
      startPressing(fingerCoords);

      const finger = getFingerState(fingerCoords);
      if (finger == null) {
        return;
      }

      focusThumb(finger.thumbIndex);
      setValueFromPointer(finger, REASONS.trackPress, nativeEvent);

      moveCount = 0;
    }

    const doc = ownerDocument(controlEl);
    doc.addEventListener('touchmove', handleTouchMove, { passive: true });
    doc.addEventListener('touchend', handleTouchEnd, { passive: true });
    doc.addEventListener('touchcancel', handleTouchEnd, { passive: true });
  }

  function onpointerdown(event: PointerEvent): void {
    pointerGesture = false;
    const control = controlEl;
    const target = getTarget(event);

    if (
      !control ||
      slider.disabled ||
      event.defaultPrevented ||
      !isElement(target) ||
      event.button !== 0
    ) {
      return;
    }

    if (isTargetDisabledThumb(target)) {
      resetPressedThumb();
      return;
    }

    const fingerCoords = { x: event.clientX, y: event.clientY };
    startPressing(fingerCoords);

    const finger = getFingerState(fingerCoords);
    if (finger == null) {
      return;
    }

    const pressedOnFocusedThumb = contains(
      slider.thumbElements[finger.thumbIndex] ?? null,
      activeElement(ownerDocument(control)),
    );

    if (pressedOnFocusedThumb) {
      event.preventDefault();
    } else {
      focusFrame.request(() => {
        focusThumb(finger.thumbIndex);
      });
    }

    slider.setDragging(true);

    const pressedOnAnyThumb = slider.pressedThumbCenterOffsetRef.current != null;
    if (!pressedOnAnyThumb) {
      setValueFromPointer(finger, REASONS.trackPress, event);
    }

    if (event.pointerId && typeof control.setPointerCapture === 'function') {
      try {
        control.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic capture errors
      }
    }

    moveCount = 0;
    pointerDownHadButtons = event.buttons !== 0;
    pointerGesture = isTouchLikePointerType(event.pointerType);

    const doc = ownerDocument(control);
    doc.addEventListener('pointermove', handleTouchMove, { passive: true });
    doc.addEventListener('pointerup', handleTouchEnd, { once: true });
    doc.addEventListener('pointercancel', handlePointerCancel, { once: true });
  }

  $effect(() => {
    if (slider.disabled) {
      stopListening();
    }
  });

  const controlAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      controlEl = node;
      stylesRef = ownerWindow(node).getComputedStyle(node);
      slider.setControlElement(node);
    });

    const unsubscribeTouchStart = addEventListener(node, 'touchstart', handleTouchStart, {
      passive: true,
    });

    return () => {
      unsubscribeTouchStart();
      focusFrame.cancel();
      stopListening();
      untrack(() => {
        if (controlEl === node) {
          controlEl = null;
          stylesRef = null;
          slider.setControlElement(null);
        }
      });
    };
  };

  const renderProps = $derived([
    {
      'data-base-ui-slider-control': slider.renderBeforeHydration ? '' : undefined,
      onpointerdown,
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
