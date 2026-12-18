import {
  getComputedStyle,
  getParentNode,
  isElement,
  isHTMLElement,
  isLastTraversableNode,
  isShadowRoot,
} from '@floating-ui/utils/dom';
import { createAttachmentKey } from 'svelte/attachments';
import { addEventListener } from '../../utils/addEventListener.js';
import { mergeCleanups } from '../../utils/mergeCleanups.js';
import { ownerDocument } from '../../utils/owner.js';
import { platform } from '../../utils/platform/index.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { useFloatingTree, type FloatingTreeStore } from '../FloatingTreeContext.svelte.js';
import type {
  ElementProps,
  FloatingRootContextInput,
  FloatingUIOpenChangeDetails,
} from '../types.js';
import { createAttribute } from '../utils/createAttribute.js';
import { contains, getTarget, isEventTargetWithin, isRootElement } from '../utils/element.js';
import { isVirtualClick } from '../utils/event.js';
import { getNodeAncestors, getNodeChildren } from '../utils/nodes.js';
import { registerDismissInsideElement } from '../utils/portalTree.js';

export type PressType = 'intentional' | 'sloppy';

export type OutsidePressEventOption =
  | PressType
  | { mouse: PressType; touch: PressType }
  | (() => PressType | { mouse: PressType; touch: PressType });

export interface CreateDismissOptions {
  enabled?: () => boolean;
  escapeKey?: () => boolean;
  referencePress?: () => boolean;
  outsidePress?: () => boolean | ((event: MouseEvent | TouchEvent) => boolean);
  outsidePressEvent?: () => OutsidePressEventOption;
  bubbles?: () =>
    boolean | { escapeKey?: boolean | undefined; outsidePress?: boolean | undefined } | undefined;
  externalTree?: FloatingTreeStore | undefined;
}

export function normalizeProp(
  normalizable?: boolean | { escapeKey?: boolean | undefined; outsidePress?: boolean | undefined },
): { escapeKey: boolean; outsidePress: boolean } {
  return {
    escapeKey:
      typeof normalizable === 'boolean' ? normalizable : (normalizable?.escapeKey ?? false),
    outsidePress:
      typeof normalizable === 'boolean' ? normalizable : (normalizable?.outsidePress ?? true),
  };
}

// Floating elements number themselves when they open, which reaches parents before their
// children. An Escape that reaches the document (focus is on `body` after a backdrop press,
// for example) bypasses the floating elements' own `onkeydown` handlers, and `stopPropagation()`
// can't stop the other document listeners. So each open floating element records its number for
// the event in the capture phase, and the newest one that doesn't let Escape bubble handles it,
// along with any newer ones that do.
let openCount = 0;
const escapeLayers = new WeakMap<Event, number>();
// The same numbering decides who owns a press: a press inside a floating element opened after this
// one (a modal Dialog that isn't nested in its tree, for example) belongs to that layer, so it
// isn't an outside press here.
const pressLayers = new WeakMap<Event, number>();

// Tracks Escape keydown events already consumed by a nested popup whose `escapeKey`
// does not bubble.
const handledEscapeEvents = new WeakSet<KeyboardEvent>();

/**
 * Marks a `keydown` Escape event as already consumed by an inner floating
 * interaction (such as a nested grid list closing on Escape) so document-level
 * dismiss listeners do not also close ancestor popups on the same event.
 */
export function markEscapeEventHandled(event: KeyboardEvent): void {
  handledEscapeEvents.add(event);
}

// Tracks ancestor FloatingTree node IDs blocked from dismissing on the same
// outside-press event when a descendant with `bubbles.outsidePress = false`
// already closed synchronously (in Svelte 5, `$state` updates synchronously
// during the same DOM event dispatch, so `child.context.open` may already be
// `false` or the child node removed before the ancestor's listener runs).
const blockedOutsidePressAncestors = new WeakMap<Event, Set<string>>();

/**
 * Closes the floating element when a dismissal is requested — by default, when
 * the user presses Escape or presses outside of the floating element.
 */
export function createDismiss(
  storeInput: FloatingRootContextInput,
  options: CreateDismissOptions = {},
): () => ElementProps {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;
  const tree = useFloatingTree(options.externalTree);

  let pressStartedInside = false;
  let pressStartPrevented = false;
  let suppressNextOutsideClick = false;
  let sawPressWhileOpen = false;
  let compositionEndPending = false;
  let currentPointerType: PointerEvent['pointerType'] = '';
  let layer = 0;

  // Assign layer top-down in `$effect.pre` so parent popups opened in the same commit
  // receive lower layer numbers than their children (matching React's top-down render order).
  $effect.pre(() => {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    if (store.open && enabled) {
      if (layer === 0) {
        openCount += 1;
        layer = openCount;
      }
    } else if (!store.open) {
      layer = 0;
    }
  });

  let touchState: {
    startTime: number;
    startX: number;
    startY: number;
    dismissOnTouchEnd: boolean;
    dismissOnMouseDown: boolean;
  } | null = null;

  const cancelDismissOnEndTimeout = Timeout.create();
  const clearInsideReactTreeTimeout = Timeout.create();
  const compositionTimeout = Timeout.create();

  function clearInsideReactTree(): void {
    clearInsideReactTreeTimeout.clear();
    getStore().context.dataRef.current.insideReactTree = false;
  }

  function hasBlockingChild(bubbleKey: '__escapeKeyBubbles' | '__outsidePressBubbles'): boolean {
    const nodeId = getStore().context.dataRef.current.floatingContext?.nodeId;
    const children = tree ? getNodeChildren(tree.nodes, nodeId) : [];

    return children.some(
      (child) => child.context?.open && !child.context.dataRef.current[bubbleKey],
    );
  }

  function isEventWithinOwnElements(event: Event): boolean {
    const store = getStore();
    return (
      isEventTargetWithin(event, store.floatingElement) ||
      isEventTargetWithin(event, store.domReferenceElement)
    );
  }

  function closeOnReferencePress(
    event: MouseEvent | PointerEvent | TouchEvent | KeyboardEvent,
  ): void {
    if (!(options.referencePress?.() ?? false)) {
      return;
    }

    getStore().setOpen(false, createChangeEventDetails(REASONS.triggerPress, event));
  }

  function closeOnEscapeKeyDown(event: KeyboardEvent): void {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    const escapeKey = options.escapeKey?.() ?? true;
    if (!store.open || !enabled || !escapeKey || event.key !== 'Escape') {
      return;
    }

    // Key code 229 indicates that an IME is processing the key event.
    const isImeKey = event.keyCode === 229;

    // Wait until IME is settled. Pressing `Escape` while composing should
    // close the compose menu, but not the floating element. The flag covers Safari, which fires
    // `compositionend` before `keydown`; the native event identifies an active composition.
    if (compositionEndPending || event.isComposing || isImeKey || handledEscapeEvents.has(event)) {
      return;
    }

    const { escapeKey: escapeKeyBubbles } = normalizeProp(options.bubbles?.());

    if (!escapeKeyBubbles && hasBlockingChild('__escapeKeyBubbles')) {
      return;
    }

    const eventDetails = createChangeEventDetails(REASONS.escapeKey, event);

    store.setOpen(false, eventDetails);

    if (!eventDetails.isCanceled) {
      event.preventDefault();
    }

    if (!escapeKeyBubbles && !eventDetails.isPropagationAllowed) {
      handledEscapeEvents.add(event);
      event.stopPropagation();
    }
  }

  function markInsideReactTree(): void {
    getStore().context.dataRef.current.insideReactTree = true;
    clearInsideReactTreeTimeout.start(0, clearInsideReactTree);
  }

  function markPressStartedInsideReactTree(event: PointerEvent | MouseEvent): void {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    if (!store.open || !enabled || event.button !== 0) {
      return;
    }

    const target = getTarget(event) as Element | null;
    if (!contains(store.floatingElement, target)) {
      return;
    }

    if (!pressStartedInside) {
      pressStartedInside = true;
      pressStartPrevented = false;
    }
  }

  function markInsidePressStartPrevented(event: PointerEvent | MouseEvent): void {
    const store = getStore();
    const enabled = options.enabled?.() ?? true;
    if (!store.open || !enabled || !event.defaultPrevented) {
      return;
    }

    if (pressStartedInside) {
      pressStartPrevented = true;
    }
  }

  $effect(() => {
    const { events } = getStore().context;
    function handleOpenChange(details: FloatingUIOpenChangeDetails): void {
      if (!details.open) {
        sawPressWhileOpen = false;
      }
    }

    events.on('openchange', handleOpenChange);
    return () => {
      events.off('openchange', handleOpenChange);
    };
  });

  $effect(() => {
    return () => {
      clearInsideReactTree();
      cancelDismissOnEndTimeout.clear();
      compositionTimeout.clear();
    };
  });

  $effect(() => {
    const store = getStore();
    const { dataRef } = store.context;
    const open = store.open;
    const enabled = options.enabled?.() ?? true;
    const floatingElement = store.floatingElement;
    const escapeKey = options.escapeKey?.() ?? true;
    const outsidePressProp = options.outsidePress?.() ?? true;
    const outsidePressEnabled = outsidePressProp !== false;
    const { escapeKey: escapeKeyBubbles, outsidePress: outsidePressBubbles } = normalizeProp(
      options.bubbles?.(),
    );

    if (!open || !enabled) {
      if (!open) {
        layer = 0;
        sawPressWhileOpen = false;
        compositionEndPending = false;
        currentPointerType = '';
        touchState = null;
      }
      return clearInsideReactTree;
    }

    const currentLayer = layer;

    dataRef.current.__escapeKeyBubbles = escapeKeyBubbles;
    dataRef.current.__outsidePressBubbles = outsidePressBubbles;

    const preventedPressSuppressionTimeout = new Timeout();
    const doc = ownerDocument(floatingElement);

    function handleCompositionEnd(): void {
      // Safari fires `compositionend` before `keydown`, so we need to wait
      // until the next tick before dismissing. Open this bounded window on compositionend
      // even when the composition began while the popup was closed.
      // https://bugs.webkit.org/show_bug.cgi?id=165004
      compositionEndPending = true;
      compositionTimeout.start(platform.engine.webkit ? 5 : 0, () => {
        compositionEndPending = false;
      });
    }

    function suppressImmediateOutsideClickAfterPreventedStart(): void {
      suppressNextOutsideClick = true;
      preventedPressSuppressionTimeout.start(0, () => {
        suppressNextOutsideClick = false;
      });
    }

    function resetPressStartState(): void {
      pressStartedInside = false;
      pressStartPrevented = false;
    }

    function getOutsidePressEvent(): PressType {
      const type = currentPointerType as 'pen' | 'mouse' | 'touch' | '';
      const computedType = type === 'pen' || !type ? 'mouse' : type;

      const outsidePressEventValue = options.outsidePressEvent?.() ?? 'sloppy';
      const resolved =
        typeof outsidePressEventValue === 'function'
          ? outsidePressEventValue()
          : outsidePressEventValue;

      if (typeof resolved === 'string') {
        return resolved;
      }

      return resolved[computedType];
    }

    function shouldIgnoreEvent(event: Event): boolean {
      const computed = getOutsidePressEvent();
      return (
        (computed === 'intentional' && event.type !== 'click') ||
        (computed === 'sloppy' && event.type === 'click')
      );
    }

    function isEventWithinFloatingTree(event: Event): boolean {
      const nodeId = dataRef.current.floatingContext?.nodeId;
      const targetIsInsideChildren =
        tree &&
        getNodeChildren(tree.nodes, nodeId).some((node) =>
          isEventTargetWithin(event, node.context?.elements.floating),
        );

      return isEventWithinOwnElements(event) || Boolean(targetIsInsideChildren);
    }

    function closeOnPressOutside(event: MouseEvent | PointerEvent | TouchEvent): void {
      if (shouldIgnoreEvent(event)) {
        if (event.type !== 'click' && !isEventWithinOwnElements(event)) {
          preventedPressSuppressionTimeout.clear();
          suppressNextOutsideClick = false;
        }
        clearInsideReactTree();
        return;
      }

      if (dataRef.current.insideReactTree) {
        clearInsideReactTree();
        return;
      }

      if ((pressLayers.get(event) ?? 0) > currentLayer) {
        return;
      }

      const target = getTarget(event);
      const inertSelector = `[${createAttribute('inert')}]`;
      const targetRoot = isElement(target) ? target.getRootNode() : null;
      const markers = Array.from(
        (isShadowRoot(targetRoot)
          ? targetRoot
          : ownerDocument(store.floatingElement)
        ).querySelectorAll(inertSelector),
      );

      const triggers = store.context.triggerElements;

      if (
        target &&
        (triggers.hasElement(target as Element) ||
          triggers.hasMatchingElement((trigger) => contains(trigger, target as Element)))
      ) {
        return;
      }

      let targetRootAncestor = isElement(target) ? target : null;
      while (targetRootAncestor && !isLastTraversableNode(targetRootAncestor)) {
        const nextParent = getParentNode(targetRootAncestor);
        if (isLastTraversableNode(nextParent) || !isElement(nextParent)) {
          break;
        }
        targetRootAncestor = nextParent;
      }

      if (
        markers.length &&
        isElement(target) &&
        !isRootElement(target) &&
        !contains(target, store.floatingElement) &&
        markers.every((marker) => !contains(targetRootAncestor, marker))
      ) {
        return;
      }

      // Check if the click occurred on a scrollbar (skip for touch events)
      if (isHTMLElement(target) && !('touches' in event)) {
        const lastTraversableNode = isLastTraversableNode(target);
        const style = getComputedStyle(target);
        const scrollRe = /auto|scroll/;
        const isScrollableX = lastTraversableNode || scrollRe.test(style.overflowX);
        const isScrollableY = lastTraversableNode || scrollRe.test(style.overflowY);

        const canScrollX =
          isScrollableX && target.clientWidth > 0 && target.scrollWidth > target.clientWidth;
        const canScrollY =
          isScrollableY && target.clientHeight > 0 && target.scrollHeight > target.clientHeight;

        const isRTL = style.direction === 'rtl';

        const pressedVerticalScrollbar =
          canScrollY &&
          (isRTL
            ? event.offsetX <= target.offsetWidth - target.clientWidth
            : event.offsetX > target.clientWidth);

        const pressedHorizontalScrollbar = canScrollX && event.offsetY > target.clientHeight;

        if (pressedVerticalScrollbar || pressedHorizontalScrollbar) {
          return;
        }
      }

      if (isEventWithinFloatingTree(event)) {
        return;
      }

      if (getOutsidePressEvent() === 'intentional') {
        if (
          (event as MouseEvent).detail !== 0 &&
          !isVirtualClick(event as MouseEvent) &&
          !sawPressWhileOpen
        ) {
          return;
        }

        if (suppressNextOutsideClick) {
          preventedPressSuppressionTimeout.clear();
          suppressNextOutsideClick = false;
          return;
        }
      }

      if (typeof outsidePressProp === 'function' && !outsidePressProp(event)) {
        return;
      }

      const nodeId = dataRef.current.floatingContext?.nodeId;
      if (
        hasBlockingChild('__outsidePressBubbles') ||
        (nodeId && blockedOutsidePressAncestors.get(event)?.has(nodeId))
      ) {
        return;
      }

      const ancestors =
        tree && nodeId && !outsidePressBubbles ? getNodeAncestors(tree.nodes, nodeId) : [];

      const eventDetails = createChangeEventDetails(REASONS.outsidePress, event);
      store.setOpen(false, eventDetails);

      if (ancestors.length > 0 && !eventDetails.isCanceled) {
        let blocked = blockedOutsidePressAncestors.get(event);
        if (!blocked) {
          blocked = new Set();
          blockedOutsidePressAncestors.set(event, blocked);
        }
        for (const ancestor of ancestors) {
          if (ancestor.id !== undefined) {
            blocked.add(ancestor.id);
          }
        }
      }

      clearInsideReactTree();
    }

    function handlePointerDown(event: PointerEvent): void {
      if (
        getOutsidePressEvent() !== 'sloppy' ||
        event.pointerType === 'touch' ||
        !store.open ||
        !(options.enabled?.() ?? true) ||
        isEventWithinOwnElements(event)
      ) {
        return;
      }

      closeOnPressOutside(event);
    }

    function handleTouchStart(event: TouchEvent): void {
      if (
        getOutsidePressEvent() !== 'sloppy' ||
        !store.open ||
        !(options.enabled?.() ?? true) ||
        isEventWithinOwnElements(event)
      ) {
        return;
      }

      const touch = event.touches?.[0];
      if (touch) {
        touchState = {
          startTime: Date.now(),
          startX: touch.clientX,
          startY: touch.clientY,
          dismissOnTouchEnd: false,
          dismissOnMouseDown: true,
        };

        cancelDismissOnEndTimeout.start(1000, () => {
          if (touchState) {
            touchState.dismissOnTouchEnd = false;
            touchState.dismissOnMouseDown = false;
          }
        });
      }
    }

    function addTargetEventListenerOnce<EventType extends Event>(
      event: EventType,
      listener: (event: EventType) => void,
    ): void {
      const target = getTarget(event);
      if (!target) {
        return;
      }

      // If propagation stops before the target, this runs on the next event of the type to reach
      // it instead, which must not be handled as the stopped one.
      const unsubscribe = addEventListener(target, event.type, (currentEvent) => {
        unsubscribe();
        if (currentEvent === event) {
          listener(event);
        }
      });
    }

    function handleTouchStartCapture(event: TouchEvent): void {
      currentPointerType = 'touch';
      addTargetEventListenerOnce(event, handleTouchStart);
    }

    function closeOnPressOutsideCapture(event: PointerEvent | MouseEvent): void {
      cancelDismissOnEndTimeout.clear();

      if (event.type === 'pointerdown') {
        if (event.button === 0) {
          sawPressWhileOpen = true;
        }
        currentPointerType = (event as PointerEvent).pointerType;
      }

      if (event.type === 'mousedown' && touchState && !touchState.dismissOnMouseDown) {
        return;
      }

      addTargetEventListenerOnce(event, (targetEvent) => {
        if (targetEvent.type === 'pointerdown') {
          handlePointerDown(targetEvent as PointerEvent);
        } else {
          closeOnPressOutside(targetEvent as MouseEvent);
        }
      });
    }

    function handlePressEndCapture(event: PointerEvent | MouseEvent): void {
      if (event.type === 'pointercancel') {
        sawPressWhileOpen = false;
      }

      if (!pressStartedInside) {
        return;
      }

      const pressStartedInsideDefaultPrevented = pressStartPrevented;
      resetPressStartState();

      if (getOutsidePressEvent() !== 'intentional') {
        return;
      }

      if (event.type === 'pointercancel') {
        if (pressStartedInsideDefaultPrevented) {
          suppressImmediateOutsideClickAfterPreventedStart();
        }
        return;
      }

      if (isEventWithinFloatingTree(event)) {
        return;
      }

      if (pressStartedInsideDefaultPrevented) {
        suppressImmediateOutsideClickAfterPreventedStart();
        return;
      }

      if (typeof outsidePressProp === 'function' && !outsidePressProp(event as MouseEvent)) {
        return;
      }

      preventedPressSuppressionTimeout.clear();
      suppressNextOutsideClick = true;
      clearInsideReactTree();
    }

    function handleTouchMove(event: TouchEvent): void {
      if (getOutsidePressEvent() !== 'sloppy' || !touchState || isEventWithinOwnElements(event)) {
        return;
      }

      const touch = event.touches?.[0];
      if (!touch) {
        return;
      }

      const deltaX = Math.abs(touch.clientX - touchState.startX);
      const deltaY = Math.abs(touch.clientY - touchState.startY);
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      if (distance > 5) {
        touchState.dismissOnTouchEnd = true;
      }

      if (distance > 10) {
        closeOnPressOutside(event);
        cancelDismissOnEndTimeout.clear();
        touchState = null;
      }
    }

    function handleTouchMoveCapture(event: TouchEvent): void {
      addTargetEventListenerOnce(event, handleTouchMove);
    }

    function handleTouchEnd(event: TouchEvent): void {
      if (getOutsidePressEvent() !== 'sloppy' || !touchState || isEventWithinOwnElements(event)) {
        return;
      }

      if (touchState.dismissOnTouchEnd) {
        closeOnPressOutside(event);
      }

      cancelDismissOnEndTimeout.clear();
      touchState = null;
    }

    function handleTouchEndCapture(event: TouchEvent): void {
      addTargetEventListenerOnce(event, handleTouchEnd);
    }

    // Recorded in the capture phase, so every open floating element has claimed the press before
    // the target-phase `closeOnPressOutside` checks run.
    function recordPressLayer(event: Event): void {
      if (isEventTargetWithin(event, store.floatingElement)) {
        pressLayers.set(event, Math.max(pressLayers.get(event) ?? 0, currentLayer));
      }
    }

    const unsubscribe = mergeCleanups(
      addEventListener(doc, 'pointerdown', recordPressLayer, true),
      addEventListener(doc, 'mousedown', recordPressLayer, true),
      addEventListener(doc, 'click', recordPressLayer, true),
      addEventListener(doc, 'touchmove', recordPressLayer, { capture: true, passive: true }),
      addEventListener(doc, 'touchend', recordPressLayer, { capture: true, passive: true }),
      escapeKey &&
        mergeCleanups(
          addEventListener(
            doc,
            'keydown',
            (event) => {
              if (!escapeKeyBubbles) {
                escapeLayers.set(event, Math.max(escapeLayers.get(event) ?? 0, currentLayer));
              }
            },
            true,
          ),
          addEventListener(doc, 'keydown', (event) => {
            if (currentLayer >= (escapeLayers.get(event) ?? 0)) {
              closeOnEscapeKeyDown(event);
            }
          }),
          addEventListener(doc, 'compositionend', handleCompositionEnd),
        ),
      outsidePressEnabled &&
        mergeCleanups(
          addEventListener(doc, 'click', closeOnPressOutsideCapture, true),
          addEventListener(doc, 'pointerdown', closeOnPressOutsideCapture, true),
          addEventListener(doc, 'pointerup', handlePressEndCapture, true),
          addEventListener(doc, 'pointercancel', handlePressEndCapture, true),
          addEventListener(doc, 'mousedown', closeOnPressOutsideCapture, true),
          addEventListener(doc, 'mouseup', handlePressEndCapture, true),
          addEventListener(doc, 'touchstart', handleTouchStartCapture, {
            capture: true,
            passive: true,
          }),
          addEventListener(doc, 'touchmove', handleTouchMoveCapture, {
            capture: true,
            passive: true,
          }),
          addEventListener(doc, 'touchend', handleTouchEndCapture, {
            capture: true,
            passive: true,
          }),
        ),
    );

    return () => {
      unsubscribe();
      preventedPressSuppressionTimeout.clear();
      resetPressStartState();
      suppressNextOutsideClick = false;
    };
  });

  const registerFloatingInside = (node: HTMLElement) =>
    registerDismissInsideElement(node, markInsideReactTree);

  const reference: Record<string, any> = {
    onkeydown: closeOnEscapeKeyDown,
    onpointerdown: closeOnReferencePress,
    onclick: closeOnReferencePress,
  };

  const floating: Record<string, any> = {
    [createAttachmentKey()]: registerFloatingInside,
    onkeydown: closeOnEscapeKeyDown,
    onpointerdown: markInsidePressStartPrevented,
    onmousedown: markInsidePressStartPrevented,
    onclickcapture: markInsideReactTree,
    onmousedowncapture(event: MouseEvent) {
      markInsideReactTree();
      markPressStartedInsideReactTree(event);
    },
    onpointerdowncapture(event: PointerEvent) {
      markInsideReactTree();
      markPressStartedInsideReactTree(event);
    },
    onmouseupcapture: markInsideReactTree,
    ontouchendcapture: markInsideReactTree,
    ontouchmovecapture: markInsideReactTree,
  };

  return () => ((options.enabled?.() ?? true) ? { reference, floating, trigger: reference } : {});
}
