import { untrack } from 'svelte';
import { isElementDisabled } from '../../utils/isElementDisabled.js';
import {
  ARROW_DOWN,
  ARROW_LEFT,
  ARROW_RIGHT,
  ARROW_UP,
  END,
  HOME,
  findNonDisabledListIndex,
  getMaxListIndex,
  getMinListIndex,
  isIndexOutOfListBounds,
  isListIndexDisabled,
  isNativeInput,
  scrollIntoViewIfNeeded,
  stopEvent,
  type DisabledIndices,
  type ModifierKey,
} from './composite.js';
import { ACTIVE_COMPOSITE_ITEM } from './constants.js';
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

    if (hasSetDefaultIndex) {
      const nextIdx = highlightedElement ? (indexMap.get(highlightedElement) ?? -1) : -1;
      if (nextIdx === -1) {
        const replacement = sorted[currentIdx] ?? null;
        if (!replacement || isListIndexDisabled(sorted, currentIdx, disabledIndices)) {
          const fallback = getFallbackIndex(sorted, disabledIndices);
          highlightedElement = sorted[fallback] ?? null;
          store.setHighlighted(fallback, highlightedElement);
          if (controlled === undefined) {
            untrack(() => options.onHighlightedIndexChange?.(fallback));
          }
        } else {
          highlightedElement = replacement;
          store.setHighlighted(currentIdx, replacement);
        }
      } else if (nextIdx !== currentIdx) {
        highlightedElement = sorted[nextIdx] ?? null;
        store.setHighlighted(nextIdx, highlightedElement);
        if (controlled === undefined) {
          untrack(() => options.onHighlightedIndexChange?.(nextIdx));
        }
      } else {
        store.setHighlighted(currentIdx, sorted[currentIdx] ?? null);
      }
      return;
    }

    hasSetDefaultIndex = true;
    const activeItem = sorted.find((el) => el.hasAttribute(ACTIVE_COMPOSITE_ITEM)) ?? null;
    const activeIdx = activeItem ? (indexMap.get(activeItem) ?? -1) : -1;

    if (activeIdx !== -1) {
      highlightedElement = sorted[activeIdx] ?? null;
      store.setHighlighted(activeIdx, highlightedElement);
      if (controlled === undefined) {
        untrack(() => options.onHighlightedIndexChange?.(activeIdx));
      }
    } else if (isListIndexDisabled(sorted, currentIdx, disabledIndices)) {
      const firstEnabled = findNonDisabledListIndex(sorted, { disabledIndices });
      const resolved = isIndexOutOfListBounds(sorted, firstEnabled) ? currentIdx : firstEnabled;
      highlightedElement = sorted[resolved] ?? null;
      store.setHighlighted(resolved, highlightedElement);
      if (controlled === undefined && resolved !== currentIdx) {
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

  function handleKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    flushOrderIfDirty();

    const orientation = options.orientation?.() ?? 'both';
    const grid = options.grid?.();
    const loopFocus = options.loopFocus?.() ?? true;
    const enableHomeAndEndKeys = options.enableHomeAndEndKeys?.() ?? false;
    const stopPropagation = options.stopEventPropagation?.() ?? false;
    const modifierKeys = options.modifierKeys?.() ?? [];
    const disabledIndices = options.disabledIndices?.();

    const list = orderedElements;
    if (list.length === 0) return;

    const disallowedModifiers = ['Shift', 'Control', 'Alt', 'Meta'].filter(
      (k) => !modifierKeys.includes(k as ModifierKey),
    );
    if (disallowedModifiers.some((k) => event.getModifierState?.(k))) {
      return;
    }

    const isRtl = dir.current === 'rtl';
    const horizontalForwardKey = isRtl ? ARROW_LEFT : ARROW_RIGHT;
    const horizontalBackwardKey = isRtl ? ARROW_RIGHT : ARROW_LEFT;
    const currentIndex = options.highlightedIndex?.() ?? store.highlightedIndex;

    const target = event.target as EventTarget | null;
    if (target && isNativeInput(target) && (event.key === ARROW_LEFT || event.key === ARROW_RIGHT)) {
      const input = target;
      const len = input.value.length;
      if (event.key === ARROW_LEFT && (input.selectionStart ?? 0) > 0) return;
      if (event.key === ARROW_RIGHT && (input.selectionEnd ?? 0) < len) return;
    }

    const minIndex = getMinListIndex(list, disabledIndices);
    const maxIndex = getMaxListIndex(list, disabledIndices);

    let nextIndex = currentIndex;

    if (event.key === HOME && enableHomeAndEndKeys) {
      if (!isIndexOutOfListBounds(list, minIndex)) nextIndex = minIndex;
    } else if (event.key === END && enableHomeAndEndKeys) {
      if (!isIndexOutOfListBounds(list, maxIndex)) nextIndex = maxIndex;
    } else if (grid) {
      nextIndex = grid({
        event,
        elements: list,
        highlightedIndex: currentIndex,
        minIndex,
        maxIndex,
        orientation,
        loopFocus,
        onLoop: options.onLoop
          ? (e, prev, next) => options.onLoop!(e, prev, next, list)
          : undefined,
        disabledIndices,
        rtl: isRtl,
      });
    } else {
      const isHorizontal = orientation === 'horizontal' || orientation === 'both';
      const isVertical = orientation === 'vertical' || orientation === 'both';

      const stepForward = () => {
        let candidate = findNonDisabledListIndex(list, {
          startingIndex: currentIndex,
          disabledIndices,
        });
        if (isIndexOutOfListBounds(list, candidate) && loopFocus) {
          candidate = minIndex;
          if (options.onLoop) {
            candidate = options.onLoop(event, currentIndex, candidate, list);
          }
        }
        if (!isIndexOutOfListBounds(list, candidate)) {
          nextIndex = candidate;
        }
      };

      const stepBackward = () => {
        let candidate = findNonDisabledListIndex(list, {
          startingIndex: currentIndex,
          decrement: true,
          disabledIndices,
        });
        if (isIndexOutOfListBounds(list, candidate) && loopFocus) {
          candidate = maxIndex;
          if (options.onLoop) {
            candidate = options.onLoop(event, currentIndex, candidate, list);
          }
        }
        if (!isIndexOutOfListBounds(list, candidate)) {
          nextIndex = candidate;
        }
      };

      if (isHorizontal && event.key === horizontalForwardKey) {
        stepForward();
      } else if (isHorizontal && event.key === horizontalBackwardKey) {
        stepBackward();
      } else if (isVertical && event.key === ARROW_DOWN) {
        stepForward();
      } else if (isVertical && event.key === ARROW_UP) {
        stepBackward();
      } else {
        return;
      }
    }

    if (nextIndex !== currentIndex && !isIndexOutOfListBounds(list, nextIndex)) {
      if (stopPropagation) {
        stopEvent(event);
      } else {
        event.preventDefault();
      }
      applyHighlight(nextIndex, true);
      const nextEl = list[nextIndex];
      if (nextEl && !isElementDisabled(nextEl)) {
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
    relay: (event) => handleKeyDown(event as BaseUIEvent<KeyboardEvent>),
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
      onkeydown: handleKeyDown,
    },
  };
}
