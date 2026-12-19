<script module lang="ts">
  import { getNodeName } from '@floating-ui/utils/dom';
  import { closest } from './utils/element.js';

  const LIST_LIMIT = 20;
  let previouslyFocusedElements: WeakRef<Element>[] = [];

  function clearDisconnectedPreviouslyFocusedElements(): void {
    previouslyFocusedElements = previouslyFocusedElements.filter((entry) => {
      return entry.deref()?.isConnected;
    });
  }

  function addPreviouslyFocusedElement(element: Element | null | undefined): void {
    clearDisconnectedPreviouslyFocusedElements();
    if (element && getNodeName(element) !== 'body') {
      previouslyFocusedElements.push(new WeakRef(element));
      if (previouslyFocusedElements.length > LIST_LIMIT) {
        previouslyFocusedElements = previouslyFocusedElements.slice(-LIST_LIMIT);
      }
    }
  }

  function getPreviouslyFocusedElement(skipHidden?: boolean): Element | undefined {
    clearDisconnectedPreviouslyFocusedElements();
    for (let i = previouslyFocusedElements.length - 1; i >= 0; i -= 1) {
      const element = previouslyFocusedElements[i].deref();
      // The marker skips elements outside an open popup, such as behind a modal.
      if (!skipHidden || !closest(element, '[hidden],[data-base-ui-inert]')) {
        return element;
      }
    }
    return undefined;
  }
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { isHTMLElement } from '@floating-ui/utils/dom';
  import { addEventListener } from '../utils/addEventListener.js';
  import { mergeCleanups } from '../utils/mergeCleanups.js';
  import { ownerDocument, ownerWindow } from '../utils/owner.js';
  import { platform } from '../utils/platform/index.js';
  import { Timeout } from '../utils/timeout.svelte.js';
  import { AnimationFrame } from '../utils/animationFrame.svelte.js';
  import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
  import { REASONS } from '../internals/reasons.js';
  import { useFloatingTree, type FloatingTreeStore } from './FloatingTreeContext.svelte.js';
  import { useFloatingPortalContext } from './FloatingPortalContext.svelte.js';
  import FocusGuard from './FocusGuard.svelte';
  import type {
    FloatingRootContext,
    FloatingUIOpenChangeDetails,
    InitialFocusProp,
    InteractionType,
    ReturnFocusProp,
  } from './types.js';
  import { CLICK_TRIGGER_IDENTIFIER } from './utils/constants.js';
  import { createAttribute } from './utils/createAttribute.js';
  import {
    activeElement,
    contains,
    getFloatingFocusElement,
    getTarget,
    isElementVisible,
    isTypeableCombobox,
    isTypeableElement,
  } from './utils/element.js';
  import { enqueueFocus } from './utils/enqueueFocus.js';
  import { isVirtualClick, isVirtualPointerEvent, stopEvent } from './utils/event.js';
  import { markOthers } from './utils/markOthers.js';
  import { getNodeAncestors, getNodeChildren } from './utils/nodes.js';
  import {
    focusable,
    getNextTabbable,
    getPreviousTabbable,
    getTabbableNearElement,
    isOutsideEvent,
    isTabbable,
    tabbable,
    type FocusableElement,
  } from './utils/tabbable.js';

  function getFirstTabbableElement(container: Element | null): Element | null {
    if (!container) {
      return null;
    }
    if (isTabbable(container)) {
      return container;
    }
    return tabbable(container)[0] || container;
  }

  function getEventType(
    event: Event | undefined,
    lastInteractionType?: InteractionType,
  ): InteractionType {
    if (!event) {
      return lastInteractionType || '';
    }
    const win = ownerWindow(getTarget(event));
    if (event instanceof win.KeyboardEvent) {
      return 'keyboard';
    }
    if (event instanceof win.FocusEvent) {
      return lastInteractionType || 'keyboard';
    }
    if ('pointerType' in event) {
      return (
        ((event as PointerEvent).pointerType as InteractionType) ||
        (isVirtualClick(event as PointerEvent) ? 'keyboard' : lastInteractionType || 'mouse')
      );
    }
    if ('touches' in event) {
      return 'touch';
    }
    if (event instanceof win.MouseEvent) {
      return lastInteractionType || (event.detail === 0 ? 'keyboard' : 'mouse');
    }
    return '';
  }

  function handleTabIndex(floatingFocusElement: HTMLElement): void {
    if (
      floatingFocusElement.hasAttribute('tabindex') &&
      !floatingFocusElement.hasAttribute('data-tabindex')
    ) {
      return;
    }

    if (!floatingFocusElement.getAttribute('role')?.includes('dialog')) {
      return;
    }

    const focusableElements = focusable(floatingFocusElement);
    const tabbableContent = focusableElements.filter((element) => {
      const dataTabIndex = element.getAttribute('data-tabindex') || '';
      return (
        isTabbable(element) ||
        (element.hasAttribute('data-tabindex') && !dataTabIndex.startsWith('-'))
      );
    });
    const tabIndex = floatingFocusElement.getAttribute('tabindex');

    if (tabbableContent.length === 0) {
      if (tabIndex !== '0') {
        floatingFocusElement.setAttribute('tabindex', '0');
        floatingFocusElement.setAttribute('data-tabindex', '0');
      }
    } else if (
      tabIndex !== '-1' ||
      (floatingFocusElement.hasAttribute('data-tabindex') &&
        floatingFocusElement.getAttribute('data-tabindex') !== '-1')
    ) {
      floatingFocusElement.setAttribute('tabindex', '-1');
      floatingFocusElement.setAttribute('data-tabindex', '-1');
    }
  }

  type FocusTarget = HTMLElement | null | (() => HTMLElement | null) | undefined;

  function resolveElement(target: FocusTarget): HTMLElement | null {
    if (!target) {
      return null;
    }
    if (typeof target === 'function') {
      return target();
    }
    return target;
  }

  export interface FloatingFocusManagerProps {
    context: FloatingRootContext;
    openInteractionType?: InteractionType | null | undefined;
    disabled?: boolean | undefined;
    initialFocus?: InitialFocusProp;
    returnFocus?: ReturnFocusProp;
    explicitReturnFocus?: boolean | undefined;
    restoreFocus?: boolean | 'popup' | undefined;
    modal?: boolean | undefined;
    closeOnFocusOut?: boolean | undefined;
    nextFocusableElement?: FocusTarget;
    previousFocusableElement?: FocusTarget;
    beforeContentFocusGuardRef?: HTMLSpanElement | null | undefined;
    externalTree?: FloatingTreeStore | undefined;
    getInsideElements?: (() => Array<Element | null | undefined>) | undefined;
    children?: Snippet | undefined;
  }

  let {
    context: store,
    openInteractionType = '',
    disabled = false,
    initialFocus = true,
    returnFocus = true,
    explicitReturnFocus,
    restoreFocus = false,
    modal = true,
    closeOnFocusOut = true,
    nextFocusableElement,
    previousFocusableElement,
    beforeContentFocusGuardRef = $bindable<HTMLSpanElement | null | undefined>(),
    externalTree,
    getInsideElements,
    children,
  }: FloatingFocusManagerProps = $props();

  const tree = useFloatingTree((() => externalTree)());
  const portalContext = useFloatingPortalContext();

  const events = $derived(store.context.events);
  const dataRef = $derived(store.context.dataRef);

  let beforeGuardEl = $state.raw<HTMLSpanElement | null>(null);
  let afterGuardEl = $state.raw<HTMLSpanElement | null>(null);

  $effect.pre(() => {
    beforeContentFocusGuardRef = beforeGuardEl;
    if (portalContext) {
      portalContext.beforeInsideRef.current = beforeGuardEl;
    }
  });

  $effect.pre(() => {
    if (portalContext) {
      portalContext.afterInsideRef.current = afterGuardEl;
    }
  });

  let preventReturnFocus = false;
  let isPointerDown = false;
  let pointerDownOutside = false;
  let lastFocusedTabbable: FocusableElement | null = null;
  let closeType: InteractionType = '';
  let lastInteractionType: InteractionType = '';

  const blurTimeout = Timeout.create();
  const pointerDownTimeout = Timeout.create();
  const restoreFocusFrame = AnimationFrame.create();

  $effect(() => () => {
    blurTimeout.clear();
    pointerDownTimeout.clear();
    restoreFocusFrame.cancel();
  });

  const open = $derived(store.open);
  const domReference = $derived(store.domReferenceElement);
  const floating = $derived(store.floatingElement);
  const floatingFocusElement = $derived(getFloatingFocusElement(floating));
  const ignoreInitialFocus = $derived(initialFocus === false);
  const isUntrappedTypeableCombobox = $derived(
    isTypeableCombobox(domReference) && ignoreInitialFocus,
  );
  const isInsidePortal = portalContext != null;

  function getNodeId(): string | undefined {
    return dataRef.current.floatingContext?.nodeId;
  }

  function getTabbableContent(
    container: Element | null = floatingFocusElement,
  ): FocusableElement[] {
    return container ? tabbable(container) : [];
  }

  function getResolvedInsideElements(): Element[] {
    return getInsideElements?.().filter((el): el is Element => el != null) ?? [];
  }

  // Prevent Tab from escaping modal when there are no tabbable elements
  $effect(() => {
    if (disabled || !modal) {
      return undefined;
    }

    const focusEl = floatingFocusElement;
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Tab') {
        if (
          contains(focusEl, activeElement(ownerDocument(focusEl))) &&
          getTabbableContent(focusEl).length === 0 &&
          !isUntrappedTypeableCombobox
        ) {
          stopEvent(event);
        }
      }
    }

    const doc = ownerDocument(focusEl);
    return addEventListener(doc, 'keydown', onKeyDown);
  });

  // Track pointer/keyboard interactions
  $effect(() => {
    if (disabled || !open) {
      return undefined;
    }

    const focusEl = floatingFocusElement;
    const doc = ownerDocument(focusEl);

    function clearPointerDownOutside(): void {
      pointerDownOutside = false;
    }

    function onPointerDown(event: PointerEvent): void {
      const target = getTarget(event) as Element | null;
      const insideElements = getResolvedInsideElements();
      const pointerTargetInside =
        contains(floating, target) ||
        contains(domReference, target) ||
        contains(portalContext?.portalNode, target) ||
        insideElements.some((element) => element === target || contains(element, target));
      pointerDownOutside = !pointerTargetInside;
      lastInteractionType = (event.pointerType as InteractionType) || 'keyboard';

      if (closest(target, `[${CLICK_TRIGGER_IDENTIFIER}]`)) {
        isPointerDown = true;
        pointerDownTimeout.start(0, () => {
          isPointerDown = false;
        });
      }
    }

    function onKeyDown(): void {
      lastInteractionType = 'keyboard';
    }

    return mergeCleanups(
      addEventListener(doc, 'pointerdown', onPointerDown, true),
      addEventListener(doc, 'pointerup', clearPointerDownOutside, true),
      addEventListener(doc, 'pointercancel', clearPointerDownOutside, true),
      addEventListener(doc, 'keydown', onKeyDown, true),
      clearPointerDownOutside,
    );
  });

  // Close on focus out and restore focus within floating tree when needed
  $effect(() => {
    if (disabled || !closeOnFocusOut) {
      return undefined;
    }

    const focusEl = floatingFocusElement;
    const domRefEl = isHTMLElement(domReference) ? domReference : null;
    const floatingEl = floating;
    if (!floatingEl && !domRefEl) {
      return undefined;
    }

    const doc = ownerDocument(focusEl);

    function handlePointerDown(): void {
      isPointerDown = true;
      pointerDownTimeout.start(0, () => {
        isPointerDown = false;
      });
    }

    function handleFocusIn(event: FocusEvent): void {
      const target = getTarget(event) as FocusableElement | null;
      if (isTabbable(target)) {
        lastFocusedTabbable = target;
      }
    }

    let disposed = false;
    const currentDataRef = dataRef;
    const untrapped = isUntrappedTypeableCombobox;

    function restoreFocusInside(): void {
      if (isHTMLElement(focusEl)) {
        focusEl.focus();
        if (restoreFocus === 'popup') {
          restoreFocusFrame.request(() => {
            const currentActiveElement = activeElement(doc);
            if (currentActiveElement == null || currentActiveElement === doc.body) {
              focusEl.focus();
            }
          });
          return;
        }
      }

      const tabbableContent = getTabbableContent(focusEl) as Array<Element | null>;
      const prevTabbable = lastFocusedTabbable;
      const nodeToFocus =
        (prevTabbable && tabbableContent.includes(prevTabbable) ? prevTabbable : null) ||
        tabbableContent[tabbableContent.length - 1] ||
        focusEl;

      if (isHTMLElement(nodeToFocus)) {
        nodeToFocus.focus();
      }
    }

    function handleFocusOutside(event: FocusEvent): void {
      const relatedTarget = event.relatedTarget as HTMLElement | null;
      const currentTarget = event.currentTarget;
      const target = getTarget(event) as HTMLElement | null;

      if (modal && relatedTarget == null && target != null && contains(floatingEl, target)) {
        addPreviouslyFocusedElement(target);
      }

      queueMicrotask(() => {
        if (disposed) {
          return;
        }
        const nodeId = currentDataRef.current.floatingContext?.nodeId;
        const triggers = store.context.triggerElements;
        const insideElements = getResolvedInsideElements();
        const isRelatedFocusGuard =
          relatedTarget?.hasAttribute(createAttribute('focus-guard')) &&
          [
            beforeGuardEl,
            afterGuardEl,
            portalContext?.beforeInsideRef.current,
            portalContext?.afterInsideRef.current,
            portalContext?.beforeOutsideRef.current,
            portalContext?.afterOutsideRef.current,
            resolveElement(previousFocusableElement),
            resolveElement(nextFocusableElement),
          ].includes(relatedTarget);

        const movedToUnrelatedNode = !(
          contains(domRefEl, relatedTarget) ||
          contains(floatingEl, relatedTarget) ||
          contains(relatedTarget, floatingEl) ||
          contains(portalContext?.portalNode, relatedTarget) ||
          insideElements.some(
            (element) => element === relatedTarget || contains(element, relatedTarget),
          ) ||
          triggers.hasMatchingElement((trigger) => contains(trigger, relatedTarget)) ||
          isRelatedFocusGuard ||
          (tree &&
            (getNodeChildren(tree.nodes, nodeId).find(
              (node) =>
                contains(node.context?.elements.floating, relatedTarget) ||
                (relatedTarget?.shadowRoot != null &&
                  contains(node.context?.elements.floating, activeElement(doc))) ||
                contains(node.context?.elements.domReference, relatedTarget),
            ) ||
              getNodeAncestors(tree.nodes, nodeId).find(
                (node) =>
                  [
                    node.context?.elements.floating,
                    getFloatingFocusElement(node.context?.elements.floating),
                  ].includes(relatedTarget) ||
                  node.context?.elements.domReference === relatedTarget,
              )))
        );

        if (currentTarget === domRefEl && focusEl) {
          handleTabIndex(focusEl);
        }

        if (
          restoreFocus &&
          currentTarget !== domRefEl &&
          !isElementVisible(target) &&
          activeElement(doc) === doc.body
        ) {
          lastFocusedTabbable = null;
          restoreFocusInside();
        } else if (relatedTarget && !contains(floatingEl, relatedTarget)) {
          lastFocusedTabbable = null;
        }

        if (currentDataRef.current.insideReactTree) {
          currentDataRef.current.insideReactTree = false;
          return;
        }

        if (
          (untrapped ? true : !modal) &&
          relatedTarget &&
          movedToUnrelatedNode &&
          !isPointerDown &&
          (untrapped || relatedTarget !== getPreviouslyFocusedElement())
        ) {
          preventReturnFocus = true;
          // A popup that stays mounted after it closed (during its exit animation or after
          // `preventUnmountOnClose()`) already reported that close.
          if (store.open) {
            store.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
          }
        }
      });
    }

    function markInsideReactTree(): void {
      if (pointerDownOutside) {
        return;
      }
      dataRef.current.insideReactTree = true;
      blurTimeout.start(0, () => {
        dataRef.current.insideReactTree = false;
      });
    }

    // WebKit and Firefox do not dispatch `focusout` when a focused descendant is
    // removed from the DOM; observe removals when `restoreFocus` is enabled.
    let removalObserver: MutationObserver | null = null;
    if (restoreFocus && floatingEl && typeof MutationObserver !== 'undefined') {
      removalObserver = new MutationObserver((mutations) => {
        if (disposed || !lastFocusedTabbable || lastFocusedTabbable.isConnected) {
          return;
        }
        const hadRemoval = mutations.some((m) => m.removedNodes.length > 0);
        if (hadRemoval && activeElement(doc) === doc.body) {
          lastFocusedTabbable = null;
          restoreFocusInside();
        } else if (activeElement(doc) !== doc.body && !contains(floatingEl, activeElement(doc))) {
          lastFocusedTabbable = null;
        }
      });
      removalObserver.observe(floatingEl, { childList: true, subtree: true });
    }

    return mergeCleanups(
      () => {
        disposed = true;
        removalObserver?.disconnect();
      },
      domRefEl && addEventListener(domRefEl, 'focusout', handleFocusOutside),
      domRefEl && addEventListener(domRefEl, 'pointerdown', handlePointerDown),
      floatingEl && addEventListener(floatingEl, 'focusin', handleFocusIn),
      floatingEl && addEventListener(floatingEl, 'focusout', handleFocusOutside),
      floatingEl &&
        portalContext &&
        addEventListener(floatingEl, 'focusout', markInsideReactTree, true),
    );
  });

  // Hide everything outside the floating tree from assistive tech while open
  $effect(() => {
    const floatingEl = floating;
    if (disabled || !floatingEl || !open) {
      return undefined;
    }

    const portalNodes = Array.from(
      portalContext?.portalNode?.querySelectorAll(`[${createAttribute('portal')}]`) || [],
    );

    const ancestors = tree ? getNodeAncestors(tree.nodes, getNodeId()) : [];
    const rootAncestorComboboxDomReference = ancestors.find((node) =>
      isTypeableCombobox(node.context?.elements.domReference || null),
    )?.context?.elements.domReference;

    const controlInsideElements = [
      floatingEl,
      ...portalNodes,
      beforeGuardEl,
      afterGuardEl,
      portalContext?.beforeOutsideRef.current,
      portalContext?.afterOutsideRef.current,
      ...getResolvedInsideElements(),
    ];
    const insideElements = [
      ...controlInsideElements,
      rootAncestorComboboxDomReference,
      resolveElement(previousFocusableElement),
      resolveElement(nextFocusableElement),
      isUntrappedTypeableCombobox ? domReference : null,
    ].filter((x): x is Element => x != null);

    const ariaHiddenCleanup = markOthers(insideElements, {
      ariaHidden: modal || isUntrappedTypeableCombobox,
      mark: false,
    });

    const markerInsideElements = [floatingEl, ...portalNodes].filter(
      (x): x is Element => x != null,
    );
    const markerCleanup = markOthers(markerInsideElements);

    return () => {
      markerCleanup();
      ariaHiddenCleanup();
    };
  });

  // Initial focus on open
  $effect.pre(() => {
    const focusEl = floatingFocusElement;
    if (!open || disabled || !isHTMLElement(focusEl)) {
      return;
    }

    closeType = '';
    lastInteractionType = '';
    preventReturnFocus = false;

    const doc = ownerDocument(focusEl);
    const previouslyFocusedElement = activeElement(doc);

    queueMicrotask(() => {
      const initialFocusValueOrFn = untrack(() => initialFocus);
      const interactionType = untrack(() => openInteractionType) || '';
      const resolvedInitialFocus =
        typeof initialFocusValueOrFn === 'function'
          ? initialFocusValueOrFn(interactionType)
          : initialFocusValueOrFn;

      if (resolvedInitialFocus === undefined || resolvedInitialFocus === false) {
        return;
      }

      if (contains(focusEl, previouslyFocusedElement)) {
        return;
      }

      let focusableElements: Array<FocusableElement> | null = null;
      const getDefaultFocusElement = () => {
        if (focusableElements == null) {
          focusableElements = getTabbableContent(focusEl);
        }
        return focusableElements[0] || focusEl;
      };

      let elToFocus: FocusableElement | null | undefined;
      if (resolvedInitialFocus === true || resolvedInitialFocus === null) {
        elToFocus = getDefaultFocusElement();
      } else {
        elToFocus = resolvedInitialFocus;
      }
      elToFocus = elToFocus || getDefaultFocusElement();

      const hadFocusInside = contains(focusEl, activeElement(doc));
      const openEvent = dataRef.current.openEvent;
      const openedByVirtualPress =
        openEvent?.type === 'mousedown' && isVirtualClick(openEvent as MouseEvent);

      void enqueueFocus(elToFocus, {
        sync: openedByVirtualPress,
        preventScroll: elToFocus === focusEl,
        shouldFocus() {
          if (!store.open) {
            return false;
          }
          if (hadFocusInside) {
            return true;
          }
          const currentActiveElement = activeElement(doc);
          const focusMovedInside =
            currentActiveElement !== elToFocus && contains(focusEl, currentActiveElement);
          return !focusMovedInside;
        },
      });
    });
  });

  // Keep reactive subscriptions active on `returnFocus` and `explicitReturnFocus` so Svelte 5.58.x
  // updates memoized prop/derived getters before unmount cleanup reads them via `untrack()`.
  $effect.pre(() => {
    void returnFocus;
    void explicitReturnFocus;
  });

  // Track return focus targets and restore focus on close/unmount
  let pendingReturnFocus: { cancelled: boolean } | null = null;

  $effect.pre(() => {
    const focusEl = floatingFocusElement;
    const floatingEl = floating;
    const domRef = domReference;

    if (disabled || !focusEl) {
      pendingReturnFocus = null;
      return undefined;
    }

    if (pendingReturnFocus) {
      pendingReturnFocus.cancelled = true;
      pendingReturnFocus = null;
    }

    const doc = ownerDocument(focusEl);
    const elementFocusedBeforeOpen = activeElement(doc);
    const preferPreviousFocus = untrack(() => openInteractionType) == null;

    // Safari and Firefox on macOS don't focus a pressed button, so record the reference instead.
    addPreviouslyFocusedElement(
      elementFocusedBeforeOpen === doc.body && !preferPreviousFocus
        ? domRef
        : elementFocusedBeforeOpen,
    );

    function onOpenChangeLocal(details: FloatingUIOpenChangeDetails): void {
      if (details.open) {
        preventReturnFocus = false;
      } else {
        closeType = getEventType(details.nativeEvent, lastInteractionType);
      }

      if (
        (details.reason === REASONS.focusOut &&
          (details.triggerElement?.hasAttribute(createAttribute('focus-guard')) ||
            details.nativeEvent?.type === 'blur')) ||
        (details.reason === REASONS.triggerHover && details.nativeEvent?.type === 'mouseleave')
      ) {
        preventReturnFocus = true;
      }

      if (details.reason !== REASONS.outsidePress) {
        return;
      }

      if (details.nested) {
        preventReturnFocus = false;
      } else if (
        details.nativeEvent &&
        (isVirtualClick(details.nativeEvent as MouseEvent) ||
          isVirtualPointerEvent(details.nativeEvent as PointerEvent))
      ) {
        preventReturnFocus = false;
      } else {
        let isPreventScrollSupported = false;
        ownerDocument(focusEl)
          .createElement('div')
          .focus({
            get preventScroll() {
              isPreventScrollSupported = true;
              return false;
            },
          });

        preventReturnFocus = !isPreventScrollSupported;
      }
    }

    const currentEvents = events;
    const currentDataRef = dataRef;
    currentEvents.on('openchange', onOpenChangeLocal);

    function getDefaultReturnElement(): Element | null {
      const referenceReturnElement = domRef?.isConnected ? domRef : null;
      const previousReturnElement =
        elementFocusedBeforeOpen?.isConnected && getNodeName(elementFocusedBeforeOpen) !== 'body'
          ? elementFocusedBeforeOpen
          : null;

      return (
        (preferPreviousFocus
          ? previousReturnElement || referenceReturnElement
          : referenceReturnElement || previousReturnElement) ||
        getPreviouslyFocusedElement() ||
        null
      );
    }

    return () => {
      currentEvents.off('openchange', onOpenChangeLocal);

      const activeEl = activeElement(doc);
      const insideElements = getResolvedInsideElements();
      const nodeId = currentDataRef.current.floatingContext?.nodeId;
      const isFocusInsideFloatingTree =
        contains(floatingEl, activeEl) ||
        insideElements.some((element) => element === activeEl || contains(element, activeEl)) ||
        (tree &&
          getNodeChildren(tree.nodes, nodeId, false).some((node) =>
            contains(node.context?.elements.floating, activeEl),
          ));

      // Read live reactive props directly in cleanup so updates committed right before unmount
      // (e.g. `siblingOpen` clearing `defaultReturnFocus`) are observed without a stale cache.
      const returnFocusValueOrFn = untrack(() => returnFocus);
      const capturedCloseType = closeType;
      const returnFocusValue =
        typeof returnFocusValueOrFn === 'function'
          ? returnFocusValueOrFn(capturedCloseType)
          : returnFocusValueOrFn;
      const explicitReturnElement = typeof returnFocusValue === 'object' ? returnFocusValue : null;
      const defaultReturnElement = getDefaultReturnElement();
      const defaultReturnPortal = closest(defaultReturnElement, `[${createAttribute('portal')}]`);
      const floatingPortal = closest(floatingEl, `[${createAttribute('portal')}]`);
      const isFocusInsidePortal = contains(floatingPortal, activeEl);

      const job = { cancelled: false };
      pendingReturnFocus = job;

      queueMicrotask(() => {
        if (pendingReturnFocus === job) {
          pendingReturnFocus = null;
        }
        // `true`, and `null` in case of an empty ref, fall back to the default element. That is
        // resolved again if it was removed with a popup's portal: a closing popup's elements are
        // still connected while its effects clean up, and must not be candidates.
        const returnElement =
          returnFocusValue === undefined || returnFocusValue === false
            ? null
            : explicitReturnElement ||
              (defaultReturnPortal?.isConnected === false
                ? getDefaultReturnElement()
                : defaultReturnElement);
        let tabbableReturnElement = getFirstTabbableElement(returnElement);
        // A hidden element, such as an item in a closed Select or `keepMounted` Menu, can't take
        // focus. Use the newest visible element focused before it instead, unless the closing
        // commit already moved focus (e.g. `autoFocus`).
        if (tabbableReturnElement?.isConnected && closest(tabbableReturnElement, '[hidden]')) {
          tabbableReturnElement = [activeEl, doc.body].includes(activeElement(doc))
            ? getPreviouslyFocusedElement(true) || null
            : null;
        }
        const hasExplicitReturnFocus =
          untrack(() => explicitReturnFocus) ?? typeof returnFocusValueOrFn !== 'boolean';

        if (
          !job.cancelled &&
          returnFocusValueOrFn &&
          !preventReturnFocus &&
          isHTMLElement(tabbableReturnElement) &&
          (hasExplicitReturnFocus ||
            tabbableReturnElement === activeEl ||
            activeEl === doc.body ||
            (isFocusInsidePortal && !floatingPortal?.isConnected) ||
            isFocusInsideFloatingTree)
        ) {
          const focusOptions: { preventScroll?: boolean; focusVisible?: boolean } = {
            preventScroll: true,
          };
          if (capturedCloseType === 'keyboard') {
            focusOptions.focusVisible = true;
          }
          tabbableReturnElement.focus(focusOptions);
        }

        if (!job.cancelled) {
          preventReturnFocus = false;
        }
      });
    };
  });

  // Safari WebKit scroll-jump prevention when an input inside a popup is focused on unmount
  $effect.pre(() => {
    if (!platform.engine.webkit || open || !floating) {
      return;
    }
    const activeEl = activeElement(ownerDocument(floating));
    if (!isHTMLElement(activeEl) || !isTypeableElement(activeEl)) {
      return;
    }
    if (contains(floating, activeEl)) {
      activeEl.blur();
    }
  });

  // Sync focus manager state to FloatingPortal
  $effect.pre(() => {
    if (disabled || !portalContext) {
      return undefined;
    }
    portalContext.setFocusManagerState({
      modal,
      closeOnFocusOut,
      open,
      onOpenChange: store.setOpen,
      domReference,
    });
    return () => {
      portalContext.setFocusManagerState(null);
    };
  });

  // Keep floating element tabindex in sync
  $effect.pre(() => {
    if (disabled || !floatingFocusElement) {
      return undefined;
    }
    handleTabIndex(floatingFocusElement);
    return () => {
      queueMicrotask(clearDisconnectedPreviouslyFocusedElements);
    };
  });

  const shouldRenderGuards = $derived(
    !disabled && (modal ? !isUntrappedTypeableCombobox : true) && (isInsidePortal || modal),
  );
</script>

{#if shouldRenderGuards}
  <FocusGuard
    data-type="inside"
    bind:ref={beforeGuardEl}
    onfocus={(event) => {
      if (modal) {
        const els = getTabbableContent();
        els[els.length - 1]?.focus();
      } else if (portalContext?.portalNode) {
        preventReturnFocus = false;
        if (isOutsideEvent(event, portalContext.portalNode)) {
          const nextTabbable = getNextTabbable(domReference);
          nextTabbable?.focus();
        } else {
          const target =
            resolveElement(previousFocusableElement) ?? portalContext.beforeOutsideRef.current;
          target?.focus();
        }
      }
    }}
  />
{/if}
{@render children?.()}
{#if shouldRenderGuards}
  <FocusGuard
    data-type="inside"
    bind:ref={afterGuardEl}
    onfocus={(event) => {
      if (modal) {
        getTabbableContent()[0]?.focus();
      } else if (portalContext?.portalNode) {
        if (closeOnFocusOut) {
          preventReturnFocus = true;
        }
        if (isOutsideEvent(event, portalContext.portalNode)) {
          const prevTabbable = getPreviousTabbable(domReference);
          prevTabbable?.focus();
        } else {
          // A closed popup that stays mounted for its exit animation no longer renders the
          // guards after the reference, so continue the tab order from the reference itself.
          const target =
            resolveElement(nextFocusableElement) ??
            portalContext.afterOutsideRef.current ??
            getTabbableNearElement(domReference, 1, floating);
          target?.focus();
        }
      }
    }}
  />
{/if}
