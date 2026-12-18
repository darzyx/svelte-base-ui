import { untrack } from 'svelte';
import {
  ARROW_DOWN,
  ARROW_LEFT,
  ARROW_RIGHT,
  ARROW_UP,
  COMPOSITE_KEYS,
  END,
  HOME,
  MODIFIER_KEYS,
  findNonDisabledListIndex,
  getMaxListIndex,
  getMinListIndex,
  isIndexOutOfListBounds,
  isListIndexDisabled,
  isNativeInput,
  scrollIntoViewIfNeeded,
  type DisabledIndices,
  type ModifierKey,
} from './composite.js';
import { isElementDisabled } from '../../utils/isElementDisabled.js';
import { ownerDocument } from '../../utils/owner.js';
import { activeElement, contains, getTarget } from '../../utils/shadowDom.js';
import { ACTIVE_COMPOSITE_ITEM, COMPOSITE_ROOT_ATTRIBUTE } from './constants.js';
import {
  CompositeHighlightStore,
  setCompositeRootContext,
  type CompositeMetadata,
  type CompositeRootContextValue,
} from './CompositeRootContext.svelte.js';
import type { CompositeGridNavigator } from './gridNavigation.js';
import { useDirection } from '../direction-context/index.js';
import type { BaseUIEvent } from '../../types/index.js';

export interface CreateCompositeRootOptions<Metadata = any> {
  orientation?: () => 'horizontal' | 'vertical' | 'both';
  grid?: () => CompositeGridNavigator | undefined;
  loopFocus?: () => boolean;
  onLoop?:
    | ((
        event: KeyboardEvent,
        prevIndex: number,
        nextIndex: number,
        elements: ReadonlyArray<HTMLElement>,
      ) => number)
    | undefined;
  enableHomeAndEndKeys?: () => boolean;
  stopEventPropagation?: () => boolean;
  modifierKeys?: () => readonly ModifierKey[];
  highlightItemOnHover?: () => boolean;
  disabledIndices?: () => DisabledIndices | undefined;
  highlightedIndex?: () => number | undefined;
  onHighlightedIndexChange?: (index: number) => void;
  onMapChange?: (map: Map<HTMLElement, CompositeMetadata<Metadata>>) => void;
  getRootElement?: () => HTMLElement | null;
}

function compareDocumentPosition(a: HTMLElement, b: HTMLElement): number {
  if (a === b) return 0;
  const pos = a.compareDocumentPosition(b);
  if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
  if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
  return 0;
}

function getFallbackIndex(
  elements: ReadonlyArray<HTMLElement>,
  disabledIndices?: DisabledIndices,
): number {
  const activeIndex = elements.findIndex(
    (el, i) =>
      el.hasAttribute(ACTIVE_COMPOSITE_ITEM) && !isListIndexDisabled(elements, i, disabledIndices),
  );
  if (activeIndex !== -1) {
    return activeIndex;
  }
  const firstEnabled = findNonDisabledListIndex(elements, { disabledIndices });
  return isIndexOutOfListBounds(elements, firstEnabled) ? 0 : firstEnabled;
}

export function createCompositeRoot<Metadata = any>(
  options: CreateCompositeRootOptions<Metadata> = {},
) {
  const dir = useDirection();
  const store = new CompositeHighlightStore(untrack(() => options.highlightedIndex?.() ?? 0));
  const rawMetadataMap = new Map<HTMLElement, Metadata | undefined>();
  const indexMap = new Map<HTMLElement, number>();
  let orderedElements = $state.raw<HTMLElement[]>([]);
  let dirty = false;
  let flushScheduled = false;
  let hasSetDefaultIndex = false;
  let highlightedElement: HTMLElement | null = null;

  function applyHighlight(nextIndex: number, shouldScrollIntoView = false): void {
    flushOrderIfDirty();
    const target = orderedElements[nextIndex] ?? null;
    highlightedElement = target;
    store.setHighlighted(nextIndex, target);
    options.onHighlightedIndexChange?.(nextIndex);
    if (shouldScrollIntoView) {
      const root = options.getRootElement?.() ?? null;
      scrollIntoViewIfNeeded(root, target, dir.current, options.orientation?.() ?? 'both');
    }
  }

  function flushOrderIfDirty(): void {
    if (!dirty) {
      return;
    }
    dirty = false;
    flushScheduled = false;

    const sorted = Array.from(rawMetadataMap.keys()).sort(compareDocumentPosition);
    orderedElements = sorted;

    indexMap.clear();
    const metaMap = new Map<HTMLElement, CompositeMetadata<Metadata>>();
    for (let i = 0; i < sorted.length; i += 1) {
      const el = sorted[i];
      indexMap.set(el, i);
      const rawMeta = rawMetadataMap.get(el);
      metaMap.set(el, { ...(rawMeta as any), index: i });
    }

    untrack(() => {
      options.onMapChange?.(metaMap);
    });

    if (sorted.length === 0) {
      highlightedElement = null;
      store.setHighlighted(0, null);
      return;
    }

    const disabledIndices = untrack(() => options.disabledIndices?.());
    const controlled = untrack(() => options.highlightedIndex?.());
    const currentIdx = controlled ?? store.highlightedIndex;
    const rootEl = untrack(() => options.getRootElement?.() ?? null);
    // An item can take focus before it registers, for example with `autofocus`. Its focus handler
    // reports index -1 then, so the tab stop moves to it here once the list resolves.
    const focusedElement = activeElement(ownerDocument(rootEl ?? sorted[0] ?? null));

    if (hasSetDefaultIndex) {
      const nextIdx = highlightedElement ? (indexMap.get(highlightedElement) ?? -1) : -1;
      const focusedIndex = focusedElement
        ? (indexMap.get(focusedElement as HTMLElement) ?? -1)
        : -1;
      if (nextIdx === -1 && focusedIndex !== -1) {
        highlightedElement = sorted[focusedIndex] ?? null;
        store.setHighlighted(focusedIndex, highlightedElement);
        untrack(() => options.onHighlightedIndexChange?.(focusedIndex));
      } else if (nextIdx === -1) {
        const replacement = sorted[currentIdx] ?? null;
        if (!replacement || isListIndexDisabled(sorted, currentIdx, disabledIndices)) {
          const fallback = getFallbackIndex(sorted, disabledIndices);
          highlightedElement = sorted[fallback] ?? null;
          store.setHighlighted(fallback, highlightedElement);
          untrack(() => options.onHighlightedIndexChange?.(fallback));
        } else {
          highlightedElement = replacement;
          store.setHighlighted(currentIdx, replacement);
        }
      } else if (nextIdx !== currentIdx) {
        highlightedElement = sorted[nextIdx] ?? null;
        store.setHighlighted(nextIdx, highlightedElement);
        untrack(() => options.onHighlightedIndexChange?.(nextIdx));
      } else {
        store.setHighlighted(currentIdx, sorted[currentIdx] ?? null);
      }
      return;
    }

    hasSetDefaultIndex = true;
    const activeItem =
      sorted.find((el) => el === focusedElement) ??
      sorted.find((el) => el.hasAttribute(ACTIVE_COMPOSITE_ITEM)) ??
      null;
    const activeIdx = activeItem ? (indexMap.get(activeItem) ?? -1) : -1;

    if (activeIdx !== -1) {
      highlightedElement = sorted[activeIdx] ?? null;
      store.setHighlighted(activeIdx, highlightedElement);
      untrack(() => options.onHighlightedIndexChange?.(activeIdx));
    } else if (isListIndexDisabled(sorted, currentIdx, disabledIndices)) {
      const firstEnabled = findNonDisabledListIndex(sorted, { disabledIndices });
      const resolved = isIndexOutOfListBounds(sorted, firstEnabled) ? currentIdx : firstEnabled;
      highlightedElement = sorted[resolved] ?? null;
      store.setHighlighted(resolved, highlightedElement);
      if (resolved !== currentIdx) {
        untrack(() => options.onHighlightedIndexChange?.(resolved));
      }
    } else {
      highlightedElement = sorted[currentIdx] ?? null;
      store.setHighlighted(currentIdx, highlightedElement);
    }
  }

  function scheduleFlush(): void {
    dirty = true;
    if (!flushScheduled) {
      flushScheduled = true;
      queueMicrotask(() => {
        flushOrderIfDirty();
      });
    }
  }

  // Re-sort when DOM subtrees reorder without unmounting items (e.g. keyed group swaps)
  $effect(() => {
    const root = options.getRootElement?.();
    if (!root || typeof MutationObserver === 'undefined') {
      return;
    }
    const observer = new MutationObserver(() => {
      scheduleFlush();
    });
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  });

  // Re-validate tab stop when disabledIndices resolves after initial mount
  $effect.pre(() => {
    const disabledIndices = options.disabledIndices?.();
    const controlled = options.highlightedIndex?.();
    if (disabledIndices == null || controlled != null || !hasSetDefaultIndex) {
      return;
    }
    const elements = orderedElements;
    const currentIdx = store.highlightedIndex;
    if (elements.length > 0 && isListIndexDisabled(elements, currentIdx, disabledIndices)) {
      const firstEnabled = findNonDisabledListIndex(elements, { disabledIndices });
      if (!isIndexOutOfListBounds(elements, firstEnabled)) {
        highlightedElement = elements[firstEnabled] ?? null;
        store.setHighlighted(firstEnabled, highlightedElement);
        untrack(() => options.onHighlightedIndexChange?.(firstEnabled));
      }
    }
  });

  // Sync controlled highlightedIndex if provided
  $effect.pre(() => {
    const controlled = options.highlightedIndex?.();
    if (controlled !== undefined && controlled !== store.highlightedIndex) {
      flushOrderIfDirty();
      const el = orderedElements[controlled] ?? null;
      highlightedElement = el;
      store.setHighlighted(controlled, el);
    }
  });

  function registerElement(element: HTMLElement, metadata?: Metadata): () => void {
    rawMetadataMap.set(element, metadata);
    scheduleFlush();
    return () => {
      rawMetadataMap.delete(element);
      store.releaseSlot(element);
      scheduleFlush();
    };
  }

  function updateMetadata(element: HTMLElement, metadata: Metadata): void {
    if (!rawMetadataMap.has(element)) {
      return;
    }
    rawMetadataMap.set(element, metadata);
    // Re-publish map without needing a full re-sort if order is already clean
    if (!dirty && options.onMapChange) {
      const metaMap = new Map<HTMLElement, CompositeMetadata<Metadata>>();
      for (let i = 0; i < orderedElements.length; i += 1) {
        const el = orderedElements[i];
        const rawMeta = rawMetadataMap.get(el);
        metaMap.set(el, { ...(rawMeta as any), index: i });
      }
      untrack(() => {
        options.onMapChange?.(metaMap);
      });
    }
  }

  function getIndex(element: HTMLElement | null): number {
    if (!element) return -1;
    flushOrderIfDirty();
    return indexMap.get(element) ?? -1;
  }

  function isModifierKeySet(
    event: KeyboardEvent,
    ignoredModifierKeys: readonly ModifierKey[],
  ): boolean {
    for (const key of MODIFIER_KEYS) {
      if (ignoredModifierKeys.includes(key)) {
        continue;
      }
      if (event.getModifierState?.(key)) {
        return true;
      }
      if (key === 'Shift' && event.shiftKey) return true;
      if (key === 'Control' && event.ctrlKey) return true;
      if (key === 'Alt' && event.altKey) return true;
      if (key === 'Meta' && event.metaKey) return true;
    }
    return false;
  }

  function isFromOutsideRoot(event: Event): boolean {
    const root = options.getRootElement?.() ?? null;
    if (!root) {
      return false;
    }
    return !contains(root, event.target as Element);
  }

  function handleFocusIn(event: FocusEvent): void {
    if (isFromOutsideRoot(event)) {
      return;
    }
    const target = getTarget(event);
    // A focused item reports its own index, but until it updates with the index its list
    // delivered, that index is -1, for example when the item is focused in a mount effect.
    // The tab stop would then be on no item, so resolve the item from the list instead.
    flushOrderIfDirty();
    const focusedIndex = orderedElements.findIndex((item) => item === target);
    if (focusedIndex !== -1) {
      applyHighlight(focusedIndex);
    }
    if (target == null || !isNativeInput(target)) {
      return;
    }
    target.setSelectionRange(0, target.value.length);
  }

  function handleKeyDown(event: BaseUIEvent<KeyboardEvent>, fromRelay = false): void {
    if (!fromRelay && isFromOutsideRoot(event)) {
      return;
    }
    const enableHomeAndEndKeys = options.enableHomeAndEndKeys?.() ?? false;
    const isHomeOrEnd = event.key === HOME || event.key === END;
    if (!COMPOSITE_KEYS.has(event.key) || (!enableHomeAndEndKeys && isHomeOrEnd)) {
      return;
    }

    const modifierKeys = options.modifierKeys?.() ?? [];
    if (isModifierKeySet(event, modifierKeys)) {
      return;
    }

    flushOrderIfDirty();

    const orientation = options.orientation?.() ?? 'both';
    const grid = options.grid?.();
    const loopFocus = options.loopFocus?.() ?? true;
    const stopPropagation = options.stopEventPropagation?.() ?? true;
    const disabledIndices = options.disabledIndices?.();

    const list = orderedElements;
    if (list.length === 0) return;

    const isRtl = dir.current === 'rtl';
    const horizontalForwardKey = isRtl ? ARROW_LEFT : ARROW_RIGHT;
    const horizontalBackwardKey = isRtl ? ARROW_RIGHT : ARROW_LEFT;
    const forwardKey = orientation === 'vertical' ? ARROW_DOWN : horizontalForwardKey;
    const backwardKey = orientation === 'vertical' ? ARROW_UP : horizontalBackwardKey;
    const currentIndex = options.highlightedIndex?.() ?? store.highlightedIndex;

    const target = getTarget(event);
    if (target != null && isNativeInput(target) && !isElementDisabled(target)) {
      const selectionStart = target.selectionStart;
      const selectionEnd = target.selectionEnd;
      const textContent = target.value;
      if (selectionStart == null || event.shiftKey || selectionStart !== selectionEnd) {
        return;
      }
      if (event.key !== backwardKey && selectionStart < textContent.length) {
        return;
      }
      if (event.key !== forwardKey && selectionStart > 0) {
        return;
      }
    }

    const minIndex = getMinListIndex(list, disabledIndices);
    const maxIndex = getMaxListIndex(list, disabledIndices);

    let nextIndex = currentIndex;
    let gridHandledLoop = false;

    if (grid != null) {
      nextIndex = grid({
        event,
        elements: list,
        highlightedIndex: currentIndex,
        minIndex,
        maxIndex,
        orientation,
        loopFocus,
        onLoop: options.onLoop
          ? (e, prev, next) => {
              gridHandledLoop = true;
              return options.onLoop!(e, prev, next, list);
            }
          : undefined,
        disabledIndices,
        rtl: isRtl,
      });
    }

    const isForwardKey =
      (orientation !== 'vertical' && event.key === horizontalForwardKey) ||
      (orientation !== 'horizontal' && event.key === ARROW_DOWN);
    const isBackwardKey =
      (orientation !== 'vertical' && event.key === horizontalBackwardKey) ||
      (orientation !== 'horizontal' && event.key === ARROW_UP);

    if (enableHomeAndEndKeys) {
      if (event.key === HOME) {
        nextIndex = minIndex;
      } else if (event.key === END) {
        nextIndex = maxIndex;
      }
    }

    if (!gridHandledLoop && nextIndex === currentIndex && (isForwardKey || isBackwardKey)) {
      if (loopFocus && nextIndex === maxIndex && isForwardKey) {
        nextIndex = minIndex;
        if (options.onLoop) {
          nextIndex = options.onLoop(event, currentIndex, nextIndex, list);
        }
      } else if (loopFocus && nextIndex === minIndex && isBackwardKey) {
        nextIndex = maxIndex;
        if (options.onLoop) {
          nextIndex = options.onLoop(event, currentIndex, nextIndex, list);
        }
      } else {
        nextIndex = findNonDisabledListIndex(list, {
          startingIndex: nextIndex,
          decrement: isBackwardKey,
          disabledIndices,
        });
      }
    }

    if (nextIndex !== currentIndex && !isIndexOutOfListBounds(list, nextIndex)) {
      if (stopPropagation) {
        event.stopPropagation();
      }
      if (grid != null || isHomeOrEnd || isForwardKey || isBackwardKey) {
        event.preventDefault();
      }
      applyHighlight(nextIndex, true);
      const nextEl = list[nextIndex];
      if (nextEl && !(typeof nextEl.matches === 'function' && nextEl.matches(':disabled'))) {
        nextEl.focus();
      }
    }
  }

  const contextValue: CompositeRootContextValue<Metadata> = {
    get highlightedIndex() {
      return options.highlightedIndex?.() ?? store.highlightedIndex;
    },
    onHighlightedIndexChange: applyHighlight,
    getHighlightSlot: (element) => store.getSlot(element),
    releaseHighlightSlot: (element) => store.releaseSlot(element),
    get highlightItemOnHover() {
      return options.highlightItemOnHover?.() ?? false;
    },
    relay: (event) => handleKeyDown(event as BaseUIEvent<KeyboardEvent>, true),
    registerElement,
    updateMetadata,
    getIndex,
    get elements() {
      return orderedElements;
    },
  };

  setCompositeRootContext(contextValue);

  return {
    context: contextValue,
    store,
    props: {
      [COMPOSITE_ROOT_ATTRIBUTE]: '',
      onfocusin: handleFocusIn,
      onkeydown: handleKeyDown,
    },
  };
}
