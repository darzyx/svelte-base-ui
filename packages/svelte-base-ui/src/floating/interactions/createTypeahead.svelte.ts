import { Timeout } from '../../utils/timeout.svelte.js';
import type { ElementProps, FloatingRootContextInput } from '../types.js';
import {
  isElementVisible,
  isListIndexDisabled,
  type DisabledIndices,
} from '../../internals/composite/composite.js';
import { contains } from '../utils/element.js';
import { stopEvent } from '../utils/event.js';

export interface CreateTypeaheadOptions {
  listRef: () => Array<string | null>;
  elementsRef?: () => Array<HTMLElement | null>;
  activeIndex: () => number | null;
  onMatch?: (index: number, event: KeyboardEvent) => void;
  disabledIndices?: () => DisabledIndices | undefined;
  onTypingChange?: (isTyping: boolean) => void;
  onTyping?: (isTyping: boolean) => void;
  enabled?: () => boolean;
  findMatch?: (
    list: Array<string | null>,
    typedString: string,
  ) => string | null | undefined;
  resetMs?: () => number;
  ignoreKeys?: () => Array<string>;
  selectedIndex?: () => number | null;
}

const EMPTY_ELEMENTS: Array<HTMLElement | null> = [];

/**
 * Provides typeahead matching for list-based floating elements (Menu, Select, Combobox).
 */
export function createTypeahead(
  storeInput: FloatingRootContextInput,
  options: CreateTypeaheadOptions,
): () => ElementProps {
  const getStore = typeof storeInput === 'function' ? storeInput : () => storeInput;
  const timeout = Timeout.create();
  let typedString = '';
  let matchIndex: number | null = null;
  let prevIndex: number | null = options.selectedIndex?.() ?? options.activeIndex() ?? -1;

  function emitTyping(next: boolean): void {
    options.onTypingChange?.(next);
    options.onTyping?.(next);
  }

  $effect.pre(() => {
    const open = getStore().open;
    const selectedIndex = options.selectedIndex?.() ?? null;
    if (!open && selectedIndex !== null) {
      return;
    }

    timeout.clear();
    matchIndex = null;

    if (typedString !== '') {
      typedString = '';
      emitTyping(false);
    }
  });

  $effect(() => () => timeout.clear());

  function onKeyDown(event: KeyboardEvent): void {
    const listContent = options.listRef();
    const elements = options.elementsRef?.();
    const disabledIndices = options.disabledIndices?.();
    const activeIndex = options.activeIndex();
    const selectedIndex = options.selectedIndex?.() ?? null;
    const resetMs = options.resetMs?.() ?? 750;
    const ignoreKeys = options.ignoreKeys?.() ?? [];

    function isItemAvailable(index: number): boolean {
      const element = elements?.[index];
      if ((element && !isElementVisible(element)) || element?.matches(':disabled')) {
        return false;
      }
      return (
        disabledIndices == null ||
        !isListIndexDisabled(EMPTY_ELEMENTS, index, disabledIndices)
      );
    }

    function getMatchingIndex(
      list: Array<string | null>,
      str: string,
      startIndex = 0,
    ): number {
      if (list.length === 0) {
        return -1;
      }

      const normalizedStartIndex = ((startIndex % list.length) + list.length) % list.length;

      if (options.findMatch) {
        const orderedList = [
          ...list.slice(normalizedStartIndex),
          ...list.slice(0, normalizedStartIndex),
        ].map((text, offset) => {
          const idx = (normalizedStartIndex + offset) % list.length;
          return isItemAvailable(idx) ? text : null;
        });
        const match = options.findMatch(orderedList, str);
        return match ? list.indexOf(match) : -1;
      }

      const lowerStr = str.toLowerCase();

      for (let offset = 0; offset < list.length; offset += 1) {
        const index = (normalizedStartIndex + offset) % list.length;
        const text = list[index];
        if (!text?.toLowerCase().startsWith(lowerStr) || !isItemAvailable(index)) {
          continue;
        }
        return index;
      }
      return -1;
    }

    if (typedString.length > 0 && event.key === ' ') {
      stopEvent(event);
      emitTyping(true);
    }

    if (typedString.length > 0 && typedString[0] !== ' ') {
      if (getMatchingIndex(listContent, typedString) === -1 && event.key !== ' ') {
        emitTyping(false);
      }
    }

    if (
      listContent == null ||
      ignoreKeys.includes(event.key) ||
      event.key.length !== 1 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    if (getStore().open && event.key !== ' ') {
      stopEvent(event);
      emitTyping(true);
    }

    const isNewSession = typedString === '';
    if (isNewSession) {
      prevIndex = selectedIndex ?? activeIndex ?? -1;
    }

    const allowRapidSuccessionOfFirstLetter = listContent.every((text, index) =>
      text && isItemAvailable(index) ? text[0]?.toLowerCase() !== text[1]?.toLowerCase() : true,
    );

    if (allowRapidSuccessionOfFirstLetter && typedString === event.key) {
      typedString = '';
      prevIndex = matchIndex;
    }

    typedString += event.key;
    timeout.start(resetMs, () => {
      typedString = '';
      prevIndex = matchIndex;
      emitTyping(false);
    });

    const currentPrevIndex = isNewSession ? (selectedIndex ?? activeIndex ?? -1) : prevIndex;
    const startIndex = (currentPrevIndex ?? 0) + 1;

    const index = getMatchingIndex(listContent, typedString, startIndex);

    if (index !== -1) {
      options.onMatch?.(index, event);
      matchIndex = index;
    } else if (event.key !== ' ') {
      typedString = '';
      emitTyping(false);
    }
  }

  function onBlur(event: FocusEvent): void {
    const next = event.relatedTarget as Element | null;
    const store = getStore();
    const withinComposite =
      contains(store.domReferenceElement, next) || contains(store.floatingElement, next);

    if (withinComposite) {
      return;
    }

    timeout.clear();
    typedString = '';
    prevIndex = matchIndex;
    emitTyping(false);
  }

  const handlers = {
    onkeydown: onKeyDown,
    onblur: onBlur,
  };

  return () => ((options.enabled?.() ?? true) ? { reference: handlers, floating: handlers } : {});
}
