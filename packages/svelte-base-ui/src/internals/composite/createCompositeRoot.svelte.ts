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
  isNativeInput,
  scrollIntoViewIfNeeded,
  stopEvent,
  type ModifierKey,
} from './composite.js';
import {
  CompositeHighlightStore,
  setCompositeRootContext,
  type CompositeRootContextValue,
} from './CompositeRootContext.svelte.js';
import { useDirection } from '../direction-context/index.js';
import type { BaseUIEvent } from '../../types/index.js';

export interface CreateCompositeRootOptions {
  orientation?: () => 'horizontal' | 'vertical' | 'both';
  cols?: () => number;
  loopFocus?: () => boolean;
  dense?: () => boolean;
  enableHomeAndEndKeys?: () => boolean;
  stopEventPropagation?: () => boolean;
  modifierKeys?: () => readonly ModifierKey[];
  highlightItemOnHover?: () => boolean;
  disabledIndices?: () => ReadonlyArray<number> | undefined;
  highlightedIndex?: () => number | undefined;
  onHighlightedIndexChange?: (index: number) => void;
  getRootElement?: () => HTMLElement | null;
}

function compareDocumentPosition(a: HTMLElement, b: HTMLElement): number {
  if (a === b) return 0;
  const pos = a.compareDocumentPosition(b);
  if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
  if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
  return 0;
}

export function createCompositeRoot(options: CreateCompositeRootOptions = {}) {
  const dir = useDirection();
  const store = new CompositeHighlightStore(options.highlightedIndex?.() ?? 0);
  const metadataMap = new Map<HTMLElement, unknown>();
  let orderedElements = $state.raw<HTMLElement[]>([]);

  // Sync controlled highlightedIndex if provided
  $effect.pre(() => {
    const controlled = options.highlightedIndex?.();
    if (controlled !== undefined && controlled !== store.highlightedIndex) {
      store.setHighlightedIndex(controlled);
    }
  });

  function syncOrder(): void {
    orderedElements = Array.from(metadataMap.keys()).sort(compareDocumentPosition);
  }

  function registerElement(element: HTMLElement, metadata?: unknown): () => void {
    metadataMap.set(element, metadata);
    syncOrder();
    return () => {
      metadataMap.delete(element);
      syncOrder();
    };
  }

  function getIndex(element: HTMLElement | null): number {
    if (!element) return -1;
    return orderedElements.indexOf(element);
  }

  function onHighlightedIndexChange(nextIndex: number, shouldScrollIntoView = false): void {
    store.setHighlightedIndex(nextIndex);
    options.onHighlightedIndexChange?.(nextIndex);
    if (shouldScrollIntoView) {
      const target = orderedElements[nextIndex] ?? null;
      const root = options.getRootElement?.() ?? null;
      scrollIntoViewIfNeeded(
        root,
        target,
        dir.current,
        options.orientation?.() ?? 'both',
      );
    }
  }

  function handleKeyDown(event: BaseUIEvent<KeyboardEvent>): void {
    const orientation = options.orientation?.() ?? 'both';
    const cols = options.cols?.() ?? 1;
    const loopFocus = options.loopFocus?.() ?? true;
    const enableHomeAndEndKeys = options.enableHomeAndEndKeys?.() ?? false;
    const stopPropagation = options.stopEventPropagation?.() ?? false;
    const modifierKeys = options.modifierKeys?.() ?? [];
    const disabledIndices = options.disabledIndices?.();

    const list = orderedElements;
    if (list.length === 0) return;

    // Ignore if an disallowed modifier key is pressed
    const disallowedModifiers = ['Shift', 'Control', 'Alt', 'Meta'].filter(
      (k) => !modifierKeys.includes(k as ModifierKey),
    );
    if (disallowedModifiers.some((k) => event.getModifierState?.(k))) {
      return;
    }

    const isRtl = dir.current === 'rtl';
    const horizontalForwardKey = isRtl ? ARROW_LEFT : ARROW_RIGHT;
    const horizontalBackwardKey = isRtl ? ARROW_RIGHT : ARROW_LEFT;
    const isGrid = cols > 1;
    const currentIndex = store.highlightedIndex;

    let nextIndex = currentIndex;

    const isHorizontal = orientation === 'horizontal' || orientation === 'both' || isGrid;
    const isVertical = orientation === 'vertical' || orientation === 'both' || isGrid;

    // Respect caret navigation inside native text inputs
    const target = event.target as EventTarget | null;
    if (target && isNativeInput(target) && (event.key === ARROW_LEFT || event.key === ARROW_RIGHT)) {
      const input = target;
      const len = input.value.length;
      if (event.key === ARROW_LEFT && (input.selectionStart ?? 0) > 0) return;
      if (event.key === ARROW_RIGHT && (input.selectionEnd ?? 0) < len) return;
    }

    const stepForward = (amount = 1) => {
      let candidate = findNonDisabledListIndex(list, {
        startingIndex: currentIndex,
        amount,
        disabledIndices,
      });
      if (isIndexOutOfListBounds(list, candidate) && loopFocus) {
        candidate = getMinListIndex(list, disabledIndices);
      }
      if (!isIndexOutOfListBounds(list, candidate)) {
        nextIndex = candidate;
      }
    };

    const stepBackward = (amount = 1) => {
      let candidate = findNonDisabledListIndex(list, {
        startingIndex: currentIndex,
        decrement: true,
        amount,
        disabledIndices,
      });
      if (isIndexOutOfListBounds(list, candidate) && loopFocus) {
        candidate = getMaxListIndex(list, disabledIndices);
      }
      if (!isIndexOutOfListBounds(list, candidate)) {
        nextIndex = candidate;
      }
    };

    if (event.key === HOME && enableHomeAndEndKeys) {
      const min = getMinListIndex(list, disabledIndices);
      if (!isIndexOutOfListBounds(list, min)) nextIndex = min;
    } else if (event.key === END && enableHomeAndEndKeys) {
      const max = getMaxListIndex(list, disabledIndices);
      if (!isIndexOutOfListBounds(list, max)) nextIndex = max;
    } else if (isHorizontal && event.key === horizontalForwardKey) {
      stepForward(1);
    } else if (isHorizontal && event.key === horizontalBackwardKey) {
      stepBackward(1);
    } else if (isVertical && event.key === ARROW_DOWN) {
      stepForward(isGrid ? cols : 1);
    } else if (isVertical && event.key === ARROW_UP) {
      stepBackward(isGrid ? cols : 1);
    } else {
      return;
    }

    if (nextIndex !== currentIndex && !isIndexOutOfListBounds(list, nextIndex)) {
      if (stopPropagation) {
        stopEvent(event);
      } else {
        event.preventDefault();
      }
      onHighlightedIndexChange(nextIndex, true);
      const nextEl = list[nextIndex];
      if (nextEl && !isElementDisabled(nextEl)) {
        nextEl.focus();
      }
    }
  }

  const contextValue: CompositeRootContextValue = {
    get highlightedIndex() {
      return store.highlightedIndex;
    },
    onHighlightedIndexChange,
    getHighlightSlot: (index) => store.getSlot(index),
    releaseHighlightSlot: (index) => store.releaseSlot(index),
    get highlightItemOnHover() {
      return options.highlightItemOnHover?.() ?? false;
    },
    relay: (event) => handleKeyDown(event as BaseUIEvent<KeyboardEvent>),
    registerElement,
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
