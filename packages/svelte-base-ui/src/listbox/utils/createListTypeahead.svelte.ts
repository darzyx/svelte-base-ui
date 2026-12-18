import { Timeout } from '../../utils/timeout.svelte.js';
const EMPTY_ELEMENTS: Array<HTMLElement | null> = [];
import { isElementVisible } from '../../floating/utils/element.js';
import { stopEvent } from '../../floating/utils/event.js';
import {
  isListIndexDisabled,
  type DisabledIndices,
} from '../../internals/composite/composite.js';

export interface CreateListTypeaheadOptions {
  /**
   * Returns the label of the item at an index, or `null` when it has none.
   */
  getLabel: (index: number) => string | null;
  /**
   * Returns how many items there are.
   */
  getCount: () => number;
  /**
   * Returns the index of the active (focused or highlighted) item in the list.
   */
  getActiveIndex: () => number | null;
  /**
   * Callback invoked with the matching index if found as the user types.
   */
  onMatch?: ((index: number, event: KeyboardEvent) => void) | undefined;
  /**
   * Optional list of item elements, by index.
   */
  elementsRef?: { current: Array<HTMLElement | null> } | undefined;
  /**
   * Indices that are disabled, either as an array or a predicate.
   */
  disabledIndices?: (() => DisabledIndices | undefined) | undefined;
  /**
   * Callback invoked with the current typing activity as the user types.
   */
  onTyping?: ((isTyping: boolean) => void) | undefined;
  /**
   * The number of milliseconds to wait before resetting the typed string.
   * @default 750
   */
  resetMs?: number | undefined;
  /**
   * The index of the selected item in the list, if available.
   * @default null
   */
  selectedIndex?: (() => number | null | undefined) | undefined;
  /**
   * Whether typing keys are stopped from reaching other handlers. Space is always stopped while
   * the user is typing.
   * @default false
   */
  stopTypingKeys?: boolean | undefined;
}

export interface CreateListTypeaheadReturnValue {
  onKeyDown: (event: KeyboardEvent) => void;
  isTyping: () => boolean;
  endSession: () => void;
  reset: () => void;
}

/**
 * Matches items as the user types. Keys typed in quick succession build one search, which
 * starts from the item after the active one and resets after a pause. Typing the same letter
 * again cycles through the items that start with it.
 */
export function createListTypeahead(
  options: CreateListTypeaheadOptions,
): CreateListTypeaheadReturnValue {
  const {
    getLabel,
    getCount,
    elementsRef,
    getActiveIndex,
    onMatch,
    disabledIndices,
    onTyping,
    resetMs = 750,
    selectedIndex,
    stopTypingKeys = false,
  } = options;

  const timeout = Timeout.create();
  let typedString = '';
  let prevIndex: number | null = -1;
  let matchIndex: number | null = null;

  $effect(() => () => timeout.clear());

  function isTyping(): boolean {
    return typedString !== '';
  }

  function onKeyDown(event: KeyboardEvent): void {
    const currentDisabledIndices = disabledIndices?.();
    const currentSelectedIndex = selectedIndex?.() ?? null;

    function getElement(index: number): HTMLElement | null | undefined {
      return elementsRef?.current[index];
    }

    function isItemAvailable(index: number): boolean {
      const element = getElement(index);
      if ((element && !isElementVisible(element)) || element?.matches(':disabled')) {
        return false;
      }
      return (
        currentDisabledIndices == null ||
        !isListIndexDisabled(EMPTY_ELEMENTS, index, currentDisabledIndices)
      );
    }

    function getMatchingIndex(str: string, startIndex = 0): number {
      const count = getCount();
      if (count === 0) {
        return -1;
      }

      const normalizedStartIndex = ((startIndex % count) + count) % count;
      const lowerString = str.toLowerCase();

      for (let offset = 0; offset < count; offset += 1) {
        const index = (normalizedStartIndex + offset) % count;
        const text = getLabel(index);
        if (!text?.toLowerCase().startsWith(lowerString) || !isItemAvailable(index)) {
          continue;
        }
        return index;
      }
      return -1;
    }

    if (typedString.length > 0 && event.key === ' ') {
      // Space should continue the in-progress typeahead session.
      stopEvent(event);
      onTyping?.(true);
    }

    if (typedString.length > 0 && typedString[0] !== ' ') {
      if (getMatchingIndex(typedString) === -1 && event.key !== ' ') {
        onTyping?.(false);
      }
    }

    if (
      // Character key.
      event.key.length !== 1 ||
      // Modifier key.
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    if (stopTypingKeys && event.key !== ' ') {
      stopEvent(event);
      onTyping?.(true);
    }

    // Capture whether this is a new typing session before mutating the string.
    const isNewSession = typedString === '';
    if (isNewSession) {
      prevIndex = currentSelectedIndex ?? getActiveIndex() ?? -1;
    }

    // Cycle on a repeated letter unless the doubled prefix itself matches an available
    // item. For example, "aa" finds Aaron, but Aaron doesn't prevent cycling with "bb".
    if (typedString === event.key && getMatchingIndex(event.key + event.key) === -1) {
      typedString = '';
      prevIndex = matchIndex;
    }

    typedString += event.key;
    timeout.start(resetMs, () => {
      typedString = '';
      prevIndex = matchIndex;
      onTyping?.(false);
    });

    // Compute the starting index for this search.
    // If this is a new typing session (string is empty), base it on the current
    // selection/active item; otherwise continue from the last matched index.
    const effectivePrevIndex = isNewSession
      ? (currentSelectedIndex ?? getActiveIndex() ?? -1)
      : prevIndex;
    const startIndex = (effectivePrevIndex ?? 0) + 1;

    const index = getMatchingIndex(typedString, startIndex);

    if (index !== -1) {
      onMatch?.(index, event);
      matchIndex = index;
    } else if (event.key !== ' ') {
      typedString = '';
      onTyping?.(false);
    }
  }

  function endSession(): void {
    timeout.clear();
    typedString = '';
    prevIndex = matchIndex;
    onTyping?.(false);
  }

  function reset(): void {
    timeout.clear();
    matchIndex = null;

    if (typedString !== '') {
      typedString = '';
      onTyping?.(false);
    }
  }

  return { onKeyDown, isTyping, endSession, reset };
}
