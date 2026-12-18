import { AnimationFrame } from '../../utils/animationFrame.svelte.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type { ElementProps, FloatingRootContextInput } from '../types.js';
import { getTarget, isTypeableElement } from '../utils/element.js';
import { isMouseLikePointerType, isVirtualPointerEvent } from '../utils/event.js';

export interface CreateClickOptions {
  enabled?: () => boolean;
  event?: () => 'click' | 'mousedown' | 'mousedown-only';
  toggle?: () => boolean;
  ignoreMouse?: () => boolean;
  stickIfOpen?: () => boolean;
  touchOpenDelay?: () => number;
  reason?: typeof REASONS.triggerPress | typeof REASONS.inputPress;
}

/**
 * Opens or closes the floating element when clicking the reference element.
 */
export function createClick(
  storeInput: FloatingRootContextInput,
  options: CreateClickOptions = {},
): () => ElementProps {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;
  const reason = options.reason ?? REASONS.triggerPress;

  let pointerType: 'mouse' | 'pen' | 'touch' | 'virtual' | string | undefined;
  const frame = AnimationFrame.create();
  const touchOpenTimeout = Timeout.create();

  $effect(() => {
    return () => {
      frame.cancel();
      touchOpenTimeout.clear();
    };
  });

  function setOpenWithTouchDelay(
    nextOpen: boolean,
    nativeEvent: MouseEvent,
    target: HTMLElement,
    currentPointerType: string | undefined,
  ): void {
    const details = createChangeEventDetails(reason, nativeEvent, target);
    const delay = options.touchOpenDelay?.() ?? 0;

    if (nextOpen && currentPointerType === 'touch' && delay > 0) {
      touchOpenTimeout.start(delay, () => {
        getStore().setOpen(true, details);
      });
    } else {
      getStore().setOpen(nextOpen, details);
    }
  }

  function getNextOpen(
    open: boolean,
    currentTarget: EventTarget | null,
    isClickLikeOpenEvent: (eventType: string | undefined) => boolean,
  ): boolean {
    const store = getStore();
    const openEvent = store.context.dataRef.current.openEvent;
    const hasClickedOnInactiveTrigger = store.domReferenceElement !== currentTarget;

    if (open && hasClickedOnInactiveTrigger) {
      return true;
    }

    if (!open) {
      return true;
    }

    const toggle = options.toggle?.() ?? true;
    if (!toggle) {
      return true;
    }

    const stickIfOpen = options.stickIfOpen?.() ?? true;
    if (openEvent && stickIfOpen) {
      return !isClickLikeOpenEvent(openEvent.type);
    }

    return false;
  }

  const reference: Record<string, any> = {
    onpointerdown(event: PointerEvent) {
      pointerType =
        isMouseLikePointerType(event.pointerType, true) && isVirtualPointerEvent(event)
          ? 'virtual'
          : event.pointerType;
    },
    onmousedown(event: MouseEvent) {
      const eventOption = options.event?.() ?? 'click';
      const ignoreMouse = options.ignoreMouse?.() ?? false;

      if (
        event.button !== 0 ||
        eventOption === 'click' ||
        (isMouseLikePointerType(pointerType, true) && ignoreMouse)
      ) {
        return;
      }

      const store = getStore();
      const nextOpen = getNextOpen(
        store.open,
        event.currentTarget,
        (openEventType) => openEventType === 'click' || openEventType === 'mousedown',
      );

      const target = getTarget(event);
      const isTypeable = isTypeableElement(target);

      if (isTypeable || pointerType === 'virtual') {
        const pressedElement = (isTypeable ? target : event.currentTarget) as HTMLElement;

        // The reader only moves focus to its cursor after the press, so focus the trigger first.
        // Otherwise the popup records the previously focused element as where focus returns.
        // Like the browser's own mousedown focus, skip it when the default was prevented.
        if (!store.open && !isTypeable && !event.defaultPrevented) {
          pressedElement.focus({ preventScroll: true });
        }

        setOpenWithTouchDelay(nextOpen, event, pressedElement, pointerType);
        return;
      }

      const eventCurrentTarget = event.currentTarget as HTMLElement;
      const capturedPointerType = pointerType;

      frame.request(() => {
        setOpenWithTouchDelay(nextOpen, event, eventCurrentTarget, capturedPointerType);
      });
    },
    onclick(event: MouseEvent) {
      const eventOption = options.event?.() ?? 'click';
      if (eventOption === 'mousedown-only') {
        return;
      }

      const currentPointerType = pointerType;

      if (eventOption === 'mousedown' && currentPointerType) {
        pointerType = undefined;
        return;
      }

      const ignoreMouse = options.ignoreMouse?.() ?? false;
      if (isMouseLikePointerType(currentPointerType, true) && ignoreMouse) {
        return;
      }

      const store = getStore();
      const nextOpen = getNextOpen(
        store.open,
        event.currentTarget,
        (openEventType) =>
          openEventType === 'click' ||
          openEventType === 'mousedown' ||
          openEventType === 'keydown' ||
          openEventType === 'keyup',
      );

      setOpenWithTouchDelay(
        nextOpen,
        event,
        event.currentTarget as HTMLElement,
        currentPointerType,
      );
    },
    onkeydown() {
      pointerType = undefined;
    },
  };

  return () => ((options.enabled?.() ?? true) ? { reference } : {});
}
