import { Timeout } from '../../utils/timeout.svelte.js';
import type { ElementProps, FloatingRootContextInput } from '../types.js';
import { stopEvent } from '../utils/event.js';

export interface CreateTypeaheadOptions {
  listRef: () => Array<string | null>;
  activeIndex: () => number | null;
  onMatch?: (index: number) => void;
  onTypingChange?: (isTyping: boolean) => void;
  enabled?: () => boolean;
  findMatch?: (
    list: Array<string | null>,
    typedString: string,
  ) => string | null | undefined;
  resetMs?: () => number;
  ignoreKeys?: () => Array<string>;
  selectedIndex?: () => number | null;
}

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
  let prevIndex: number | null = null;
  let typing = false;

  function setTyping(next: boolean): void {
    if (typing !== next) {
      typing = next;
      options.onTypingChange?.(next);
    }
  }

  $effect.pre(() => {
    if (!getStore().open) {
      timeout.clear();
      typedString = '';
      matchIndex = null;
      prevIndex = null;
      setTyping(false);
    }
  });

  $effect(() => () => timeout.clear());

  function getMatchingIndex(
    list: Array<string | null>,
    orderedList: Array<string | null>,
    str: string,
  ): number {
    const match = options.findMatch
      ? options.findMatch(orderedList, str)
      : orderedList.find(
          (text) => text?.toLocaleLowerCase().indexOf(str.toLocaleLowerCase()) === 0,
        );
    return match ? list.indexOf(match) : -1;
  }

  function onKeyDown(event: KeyboardEvent): void {
    const listContent = options.listRef();
    const activeIndex = options.activeIndex();
    const selectedIndex = options.selectedIndex?.() ?? null;
    const resetMs = options.resetMs?.() ?? 750;
    const ignoreKeys = options.ignoreKeys?.() ?? [];

    if (typedString.length > 0 && typedString[0] !== ' ') {
      if (getMatchingIndex(listContent, listContent, typedString) === -1) {
        setTyping(false);
      } else if (event.key === ' ') {
        stopEvent(event);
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
      setTyping(true);
    }

    const allowRapidSuccessionOfFirstLetter = listContent.every((text) =>
      text ? text[0]?.toLocaleLowerCase() !== text[1]?.toLocaleLowerCase() : true,
    );

    if (allowRapidSuccessionOfFirstLetter && typedString === event.key) {
      typedString = '';
      prevIndex = matchIndex;
    }

    typedString += event.key;
    matchIndex = null;

    const currentPrevIndex = prevIndex ?? activeIndex ?? selectedIndex ?? -1;

    const orderedList = [
      ...listContent.slice((currentPrevIndex || 0) + 1),
      ...listContent.slice(0, (currentPrevIndex || 0) + 1),
    ];

    const index = getMatchingIndex(listContent, orderedList, typedString);

    if (index !== -1) {
      options.onMatch?.(index);
      matchIndex = index;
    } else if (event.key !== ' ') {
      typedString = '';
      setTyping(false);
    }

    timeout.start(resetMs, () => {
      typedString = '';
      prevIndex = matchIndex;
      setTyping(false);
    });
  }

  const handlers = {
    onkeydown: onKeyDown,
  };

  return () => ((options.enabled?.() ?? true) ? { reference: handlers, floating: handlers } : {});
}
