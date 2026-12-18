import { flushSync } from 'svelte';
import { isElement } from '@floating-ui/utils/dom';
import { addEventListener } from '../../utils/addEventListener.js';
import { mergeCleanups } from '../../utils/mergeCleanups.js';
import { ownerDocument } from '../../utils/owner.js';
import { Timeout } from '../../utils/timeout.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import {
  useFloatingParentNodeId,
  useFloatingTree,
  type FloatingTreeStore,
} from '../FloatingTreeContext.svelte.js';
import type {
  ContextData,
  Delay,
  FloatingRootContext,
  FloatingRootContextInput,
  FloatingUIOpenChangeDetails,
  HandleClose,
  HandleCloseContextBase,
  SafePolygonOptions,
} from '../types.js';
import { closest, contains, getTarget, isInteractiveElement } from '../utils/element.js';
import { isMouseLikePointerType } from '../utils/event.js';
import { getNodeChildren } from '../utils/nodes.js';
import {
  getDelay,
  getRestMs,
  isClickLikeOpenEvent as isClickLikeOpenEventShared,
  isHoverOpenEvent,
  isInsideEnabledTrigger,
} from './hoverShared.js';

export class HoverInteraction {
  pointerType: string | undefined = undefined;
  interactedInside = false;
  handler: ((event: MouseEvent) => void) | undefined = undefined;
  blockMouseMove = true;
  performedPointerEventsMutation = false;
  pointerEventsScopeElement: HTMLElement | SVGSVGElement | null = null;
  pointerEventsReferenceElement: HTMLElement | SVGSVGElement | null = null;
  pointerEventsFloatingElement: HTMLElement | null = null;
  restTimeoutPending = false;
  openChangeTimeout: Timeout = new Timeout();
  restTimeout: Timeout = new Timeout();
  handleCloseOptions: SafePolygonOptions | undefined = undefined;

  dispose = (): void => {
    this.openChangeTimeout.clear();
    this.restTimeout.clear();
  };
}

type PointerEventsMutationState = Pick<
  HoverInteraction,
  | 'performedPointerEventsMutation'
  | 'pointerEventsScopeElement'
  | 'pointerEventsReferenceElement'
  | 'pointerEventsFloatingElement'
>;

const pointerEventsMutationOwnerByScopeElement = new WeakMap<
  HTMLElement | SVGSVGElement,
  PointerEventsMutationState
>();

export function clearSafePolygonPointerEventsMutation(instance: PointerEventsMutationState): void {
  if (!instance.performedPointerEventsMutation) {
    return;
  }

  const scopeElement = instance.pointerEventsScopeElement;

  if (scopeElement && pointerEventsMutationOwnerByScopeElement.get(scopeElement) === instance) {
    instance.pointerEventsScopeElement?.style.removeProperty('pointer-events');
    instance.pointerEventsReferenceElement?.style.removeProperty('pointer-events');
    instance.pointerEventsFloatingElement?.style.removeProperty('pointer-events');
    pointerEventsMutationOwnerByScopeElement.delete(scopeElement);
  }

  instance.performedPointerEventsMutation = false;
  instance.pointerEventsScopeElement = null;
  instance.pointerEventsReferenceElement = null;
  instance.pointerEventsFloatingElement = null;
}

export function applySafePolygonPointerEventsMutation(
  instance: PointerEventsMutationState,
  options: {
    scopeElement: HTMLElement | SVGSVGElement;
    referenceElement: HTMLElement | SVGSVGElement;
    floatingElement: HTMLElement;
  },
): void {
  const { scopeElement, referenceElement, floatingElement } = options;

  const existingOwner = pointerEventsMutationOwnerByScopeElement.get(scopeElement);
  if (existingOwner && existingOwner !== instance) {
    clearSafePolygonPointerEventsMutation(existingOwner);
  }

  clearSafePolygonPointerEventsMutation(instance);
  instance.performedPointerEventsMutation = true;
  instance.pointerEventsScopeElement = scopeElement;
  instance.pointerEventsReferenceElement = referenceElement;
  instance.pointerEventsFloatingElement = floatingElement;
  pointerEventsMutationOwnerByScopeElement.set(scopeElement, instance);

  scopeElement.style.pointerEvents = 'none';
  referenceElement.style.pointerEvents = 'auto';
  floatingElement.style.pointerEvents = 'auto';
}

type HoverContextData = ContextData & {
  hoverInteractionState?: HoverInteraction | undefined;
};

function getHoverInteractionForStore(store: FloatingRootContext): HoverInteraction {
  const data = store.context.dataRef.current as HoverContextData;
  if (!data.hoverInteractionState) {
    data.hoverInteractionState = new HoverInteraction();
  }
  return data.hoverInteractionState;
}

export function createHoverInteractionSharedState(store: FloatingRootContext): HoverInteraction {
  const instance = getHoverInteractionForStore(store);

  $effect(() => {
    return instance.dispose;
  });

  return instance;
}

export interface CreateHoverReferenceOptions {
  enabled?: () => boolean;
  handleClose?: () => HandleClose | null | undefined;
  restMs?: () => number | (() => number);
  delay?: () => Delay | (() => Delay);
  move?: () => boolean;
  mouseOnly?: () => boolean;
  externalTree?: FloatingTreeStore | undefined;
  isActiveTrigger?: () => boolean;
  getTriggerElement?: () => Element | null;
  getHandleCloseContext?: () => HandleCloseContextBase | null;
  isClosing?: () => boolean | undefined;
  shouldOpen?: () => boolean;
  guardStaleOpen?: () => boolean;
}

export function createHoverReferenceInteraction(
  storeInput: FloatingRootContextInput,
  options: CreateHoverReferenceOptions = {},
): () => Record<string, any> | undefined {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;
  const tree = useFloatingTree(options.externalTree);

  const getInstance = (): HoverInteraction => getHoverInteractionForStore(getStore());

  $effect(() => {
    const instance = getInstance();
    return instance.dispose;
  });

  let isHoverCloseActive = false;

  function isClickLikeOpenEvent(): boolean {
    const store = getStore();
    return isClickLikeOpenEventShared(
      store.context.dataRef.current.openEvent?.type,
      getInstance().interactedInside,
    );
  }

  function checkShouldOpen(): boolean {
    return options.shouldOpen?.() !== false;
  }

  function isOverInactiveTrigger(
    currentDomReference: Element | null,
    currentTarget: Element,
    target: EventTarget | null,
  ): boolean {
    const allTriggers = getStore().context.triggerElements;

    if (allTriggers.hasElement(currentTarget)) {
      return !currentDomReference || !contains(currentDomReference, currentTarget);
    }

    if (!isElement(target)) {
      return false;
    }

    const targetElement = target as Element;
    return (
      allTriggers.hasMatchingElement((trigger) => contains(trigger, targetElement)) &&
      (!currentDomReference || !contains(currentDomReference, targetElement))
    );
  }

  function cleanupMouseMoveHandler(): void {
    const instance = getInstance();
    if (!instance.handler) {
      return;
    }

    const doc = ownerDocument(getStore().domReferenceElement);
    doc.removeEventListener('mousemove', instance.handler);
    instance.handler = undefined;
  }

  function clearPointerEvents(): void {
    clearSafePolygonPointerEventsMutation(getInstance());
  }

  $effect.pre(() => {
    const instance = getInstance();
    const isActive = options.isActiveTrigger?.() ?? true;
    if (isActive) {
      const hc = options.handleClose?.();
      instance.handleCloseOptions = hc?.__options;
    }
  });

  $effect(() => cleanupMouseMoveHandler);

  $effect(() => {
    const store = getStore();
    const { events } = store.context;
    const enabled = options.enabled?.() ?? true;
    if (!enabled) {
      return undefined;
    }

    function onOpenChangeLocal(details: FloatingUIOpenChangeDetails): void {
      const instance = getInstance();
      if (!details.open) {
        isHoverCloseActive = details.reason === REASONS.triggerHover;
        cleanupMouseMoveHandler();
        instance.openChangeTimeout.clear();
        instance.restTimeout.clear();
        instance.blockMouseMove = true;
        instance.restTimeoutPending = false;
      } else {
        isHoverCloseActive = false;
      }
    }

    events.on('openchange', onOpenChangeLocal);
    return () => {
      events.off('openchange', onOpenChangeLocal);
    };
  });

  $effect(() => {
    const store = getStore();
    const { dataRef } = store.context;
    const instance = getHoverInteractionForStore(store);
    const enabled = options.enabled?.() ?? true;
    if (!enabled) {
      return undefined;
    }

    const isActiveTrigger = options.isActiveTrigger?.() ?? true;
    const trigger =
      (options.getTriggerElement?.() as HTMLElement | null) ??
      (isActiveTrigger ? (store.domReferenceElement as HTMLElement | null) : null);

    if (!isElement(trigger)) {
      return undefined;
    }

    const move = options.move?.() ?? true;
    const guardStaleOpen = options.guardStaleOpen?.() ?? false;

    function closeWithDelay(event: MouseEvent, runElseBranch = true): void {
      const closeDelay = getDelay(options.delay?.() ?? 0, 'close', instance.pointerType);
      if (closeDelay) {
        instance.openChangeTimeout.start(closeDelay, () => {
          store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
          tree?.events.emit('floating.closed', event);
        });
      } else if (runElseBranch) {
        instance.openChangeTimeout.clear();
        store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
        tree?.events.emit('floating.closed', event);
      }
    }

    function onMouseEnter(event: MouseEvent): void {
      instance.openChangeTimeout.clear();
      instance.blockMouseMove = false;

      if ((options.mouseOnly?.() ?? false) && !isMouseLikePointerType(instance.pointerType)) {
        return;
      }

      const restMsValue = getRestMs(options.restMs?.() ?? 0);
      const openDelay = getDelay(options.delay?.() ?? 0, 'open', instance.pointerType);
      const eventTarget = getTarget(event);
      const currentTarget = (event.currentTarget as HTMLElement) ?? null;
      const currentDomReference = store.domReferenceElement;
      let triggerNode = currentTarget;

      if (isElement(eventTarget) && !store.context.triggerElements.hasElement(eventTarget)) {
        for (const triggerElement of store.context.triggerElements.elements()) {
          if (contains(triggerElement, eventTarget)) {
            triggerNode = triggerElement as HTMLElement;
            break;
          }
        }
      }

      if (
        isElement(currentTarget) &&
        isElement(currentDomReference) &&
        !store.context.triggerElements.hasElement(currentTarget) &&
        contains(currentTarget, currentDomReference)
      ) {
        triggerNode = currentDomReference as HTMLElement;
      }

      const isOverInactive =
        triggerNode == null
          ? false
          : isOverInactiveTrigger(currentDomReference, triggerNode, eventTarget);
      const isOpen = store.open;
      const isInClosingTransition = options.isClosing?.() ?? store.transitionStatus === 'ending';
      const isHoverCloseTransition = !isOpen && isInClosingTransition && isHoverCloseActive;
      const isReenteringSameTriggerDuringCloseTransition =
        !isOverInactive &&
        isElement(triggerNode) &&
        isElement(currentDomReference) &&
        contains(currentDomReference, triggerNode) &&
        isHoverCloseTransition;
      const isRestOnlyDelay = restMsValue > 0 && !openDelay;
      const shouldOpenImmediately =
        (isOverInactive && (isOpen || isHoverCloseTransition)) ||
        isReenteringSameTriggerDuringCloseTransition;

      const shouldOpen = !isOpen || isOverInactive;

      if (shouldOpenImmediately) {
        if (checkShouldOpen()) {
          store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, triggerNode));
        }
        return;
      }

      if (isRestOnlyDelay) {
        return;
      }

      if (openDelay) {
        instance.openChangeTimeout.start(openDelay, () => {
          if (shouldOpen && checkShouldOpen()) {
            store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, triggerNode));
          }
        });
      } else if (shouldOpen) {
        if (checkShouldOpen()) {
          store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, triggerNode));
        }
      }
    }

    function onMouseLeave(event: MouseEvent): void {
      if (isClickLikeOpenEvent()) {
        clearPointerEvents();
        return;
      }

      cleanupMouseMoveHandler();

      const domReferenceElement = store.domReferenceElement;
      const doc = ownerDocument(domReferenceElement);
      instance.restTimeout.clear();
      instance.restTimeoutPending = false;

      const handleCloseContextBase =
        dataRef.current.floatingContext ?? options.getHandleCloseContext?.();

      if (isInsideEnabledTrigger(event.relatedTarget, store.context.triggerElements)) {
        return;
      }

      const handleClose = options.handleClose?.();
      if (handleClose && handleCloseContextBase) {
        if (!store.open) {
          instance.openChangeTimeout.clear();
        }

        const currentTrigger = options.getTriggerElement?.() ?? domReferenceElement;

        instance.handler = handleClose({
          ...handleCloseContextBase,
          tree,
          x: event.clientX,
          y: event.clientY,
          onClose() {
            clearPointerEvents();
            cleanupMouseMoveHandler();
            if (
              (options.enabled?.() ?? true) &&
              !isClickLikeOpenEvent() &&
              currentTrigger === store.domReferenceElement
            ) {
              closeWithDelay(event, true);
            }
          },
        });

        doc.addEventListener('mousemove', instance.handler);
        instance.handler(event);

        return;
      }

      const shouldClose =
        instance.pointerType === 'touch'
          ? !contains(store.floatingElement, event.relatedTarget as Element | null)
          : true;

      if (shouldClose) {
        closeWithDelay(event);
      }
    }

    function onMouseOut(event: MouseEvent): void {
      if (contains(trigger, event.relatedTarget as Element | null)) {
        return;
      }
      instance.openChangeTimeout.clear();
      instance.restTimeout.clear();
      instance.restTimeoutPending = false;
    }

    const staleOpenGuard = guardStaleOpen
      ? addEventListener(trigger, 'mouseout', onMouseOut)
      : undefined;

    if (move) {
      return mergeCleanups(
        addEventListener(trigger, 'mousemove', onMouseEnter, { once: true }),
        addEventListener(trigger, 'mouseenter', onMouseEnter),
        addEventListener(trigger, 'mouseleave', onMouseLeave),
        staleOpenGuard,
      );
    }

    return mergeCleanups(
      addEventListener(trigger, 'mouseenter', onMouseEnter),
      addEventListener(trigger, 'mouseleave', onMouseLeave),
      staleOpenGuard,
    );
  });

  function setPointerRef(event: PointerEvent): void {
    getInstance().pointerType = event.pointerType;
  }

  const triggerProps: Record<string, any> = {
    onpointerdown: setPointerRef,
    onpointerenter: setPointerRef,
    onmousemove(event: MouseEvent) {
      const store = getStore();
      const instance = getHoverInteractionForStore(store);
      const trigger = event.currentTarget as HTMLElement;
      const currentDomReference = store.domReferenceElement;
      const currentOpen = store.open;
      const isOverInactive = isOverInactiveTrigger(currentDomReference, trigger, event.target);

      if ((options.mouseOnly?.() ?? false) && !isMouseLikePointerType(instance.pointerType)) {
        return;
      }

      if (currentOpen && isOverInactive && instance.handleCloseOptions?.blockPointerEvents) {
        const floatingElement = store.floatingElement;
        if (floatingElement) {
          const scopeElement =
            instance.handleCloseOptions?.getScope?.() ?? trigger.ownerDocument.body;
          applySafePolygonPointerEventsMutation(instance, {
            scopeElement,
            referenceElement: trigger,
            floatingElement,
          });
        }
      }

      const restMsValue = getRestMs(options.restMs?.() ?? 0);
      if ((currentOpen && !isOverInactive) || restMsValue === 0) {
        return;
      }

      if (
        !isOverInactive &&
        instance.restTimeoutPending &&
        event.movementX ** 2 + event.movementY ** 2 < 2
      ) {
        return;
      }

      instance.restTimeout.clear();

      function handleMouseMove(): void {
        instance.restTimeoutPending = false;

        if (isClickLikeOpenEvent()) {
          return;
        }

        const latestStore = getStore();
        const latestOpen = latestStore.open;
        if (!instance.blockMouseMove && (!latestOpen || isOverInactive) && checkShouldOpen()) {
          latestStore.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, trigger));
        }
      }

      if (instance.pointerType === 'touch') {
        flushSync(() => {
          handleMouseMove();
        });
      } else if (isOverInactive && currentOpen) {
        handleMouseMove();
      } else {
        instance.restTimeoutPending = true;
        instance.restTimeout.start(restMsValue, handleMouseMove);
      }
    },
  };

  return () => ((options.enabled?.() ?? true) ? triggerProps : undefined);
}

export interface CreateHoverFloatingOptions {
  enabled?: () => boolean;
  closeDelay?: () => number | (() => number);
  nodeId?: () => string | undefined;
}

export function createHoverFloatingInteraction(
  storeInput: FloatingRootContextInput,
  options: CreateHoverFloatingOptions = {},
): void {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;
  const tree = useFloatingTree();
  const parentId = useFloatingParentNodeId();
  const childClosedTimeout = Timeout.create();

  const getInstance = (): HoverInteraction => getHoverInteractionForStore(getStore());

  $effect(() => {
    const instance = getInstance();
    return instance.dispose;
  });

  function isClickLikeOpenEvent(): boolean {
    const store = getStore();
    return isClickLikeOpenEventShared(
      store.context.dataRef.current.openEvent?.type,
      getHoverInteractionForStore(store).interactedInside,
    );
  }

  function isHoverOpen(): boolean {
    return isHoverOpenEvent(getStore().context.dataRef.current.openEvent?.type);
  }

  function clearPointerEvents(): void {
    clearSafePolygonPointerEventsMutation(getInstance());
  }

  $effect.pre(() => {
    const store = getStore();
    const instance = getHoverInteractionForStore(store);
    if (!store.open) {
      instance.pointerType = undefined;
      instance.restTimeoutPending = false;
      instance.interactedInside = false;
      clearSafePolygonPointerEventsMutation(instance);
    }
  });

  $effect(() => {
    return () => {
      clearPointerEvents();
      childClosedTimeout.clear();
    };
  });

  $effect.pre(() => {
    const store = getStore();
    const instance = getHoverInteractionForStore(store);
    const enabled = options.enabled?.() ?? true;
    const open = store.open;
    const domReferenceElement = store.domReferenceElement;
    const floatingElement = store.floatingElement;

    if (!enabled) {
      return undefined;
    }

    if (
      open &&
      instance.handleCloseOptions?.blockPointerEvents &&
      isHoverOpen() &&
      isElement(domReferenceElement) &&
      floatingElement
    ) {
      const ref = domReferenceElement as HTMLElement | SVGSVGElement;
      const floatingEl = floatingElement;
      const doc = ownerDocument(floatingElement);

      const parentFloating = tree?.nodes.find((node) => node.id === parentId)?.context?.elements
        .floating as HTMLElement | null;

      if (parentFloating) {
        parentFloating.style.pointerEvents = '';
      }

      const cachedScopeElement =
        instance.pointerEventsScopeElement !== floatingEl
          ? instance.pointerEventsScopeElement
          : null;
      const parentScopeElement = parentFloating !== floatingEl ? parentFloating : null;
      const scopeElement =
        instance.handleCloseOptions?.getScope?.() ??
        cachedScopeElement ??
        parentScopeElement ??
        (closest(ref, '[data-rootownerid]') as HTMLElement | SVGSVGElement | null) ??
        doc.body;

      applySafePolygonPointerEventsMutation(instance, {
        scopeElement,
        referenceElement: ref,
        floatingElement: floatingEl,
      });

      return () => {
        clearSafePolygonPointerEventsMutation(instance);
      };
    }

    return undefined;
  });

  $effect(() => {
    const store = getStore();
    const { dataRef } = store.context;
    const instance = getHoverInteractionForStore(store);
    const enabled = options.enabled?.() ?? true;
    const floatingElement = store.floatingElement;
    if (!enabled || !floatingElement) {
      return undefined;
    }

    function hasParentChildren(): boolean {
      return !!(tree && parentId && getNodeChildren(tree.nodes, parentId).length > 0);
    }

    function closeWithDelay(event: MouseEvent): void {
      const closeDelay = getDelay(options.closeDelay?.() ?? 0, 'close', instance.pointerType);
      const close = () => {
        store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
        tree?.events.emit('floating.closed', event);
      };

      if (closeDelay) {
        instance.openChangeTimeout.start(closeDelay, close);
      } else {
        instance.openChangeTimeout.clear();
        close();
      }
    }

    function handleInteractInside(event: PointerEvent): void {
      const target = getTarget(event) as Element | null;
      const boundary = event.currentTarget as Element | null;
      if (!isInteractiveElement(target, boundary)) {
        instance.interactedInside = false;
        return;
      }

      const nestedTrigger = closest(target, '[aria-haspopup]');
      instance.interactedInside = nestedTrigger !== boundary && contains(boundary, nestedTrigger);
    }

    function onNodeClosed(event: MouseEvent): void {
      if (!tree || !parentId || hasParentChildren()) {
        return;
      }
      childClosedTimeout.start(0, () => {
        tree.events.off('floating.closed', onNodeClosed);
        store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
        tree.events.emit('floating.closed', event);
      });
    }

    function onFloatingMouseEnter(): void {
      instance.openChangeTimeout.clear();
      childClosedTimeout.clear();
      tree?.events.off('floating.closed', onNodeClosed);
      clearPointerEvents();
    }

    function onFloatingMouseLeave(event: MouseEvent): void {
      if (hasParentChildren() && tree) {
        tree.events.on('floating.closed', onNodeClosed);
        return;
      }

      if (isInsideEnabledTrigger(event.relatedTarget, store.context.triggerElements)) {
        return;
      }

      const currentNodeId = dataRef.current.floatingContext?.nodeId ?? options.nodeId?.();
      const relatedTarget = event.relatedTarget;
      const isMovingIntoDescendantFloating =
        tree &&
        currentNodeId &&
        isElement(relatedTarget) &&
        getNodeChildren(tree.nodes, currentNodeId, false).some((node) =>
          contains(node.context?.elements.floating, relatedTarget),
        );

      if (isMovingIntoDescendantFloating) {
        return;
      }

      if (instance.handler) {
        instance.handler(event);
        return;
      }

      clearPointerEvents();
      if (isHoverOpen() && !isClickLikeOpenEvent()) {
        closeWithDelay(event);
      }
    }

    return mergeCleanups(
      addEventListener(floatingElement, 'mouseenter', onFloatingMouseEnter),
      addEventListener(floatingElement, 'mouseleave', onFloatingMouseLeave),
      addEventListener(floatingElement, 'pointerdown', handleInteractInside, true),
      () => {
        tree?.events.off('floating.closed', onNodeClosed);
      },
    );
  });
}
