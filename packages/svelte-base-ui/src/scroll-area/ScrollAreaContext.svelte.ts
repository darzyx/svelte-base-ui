import { getContext, setContext } from 'svelte';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import type { Orientation } from '../types/index.js';
import type { ScrollAreaRootState } from './types.js';

export const scrollAreaOverflowStateMapping: StateAttributesMapping<ScrollAreaRootState> = {
  hasOverflowX(value) {
    return value ? { 'data-has-overflow-x': '' } : null;
  },
  hasOverflowY(value) {
    return value ? { 'data-has-overflow-y': '' } : null;
  },
  overflowXStart(value) {
    return value ? { 'data-overflow-x-start': '' } : null;
  },
  overflowXEnd(value) {
    return value ? { 'data-overflow-x-end': '' } : null;
  },
  overflowYStart(value) {
    return value ? { 'data-overflow-y-start': '' } : null;
  },
  overflowYEnd(value) {
    return value ? { 'data-overflow-y-end': '' } : null;
  },
  cornerHidden: () => null,
};

export interface ScrollAreaContextValue {
  readonly viewportElement: HTMLElement | null;
  readonly hovering: boolean;
  readonly scrollingX: boolean;
  readonly scrollingY: boolean;
  readonly hasOverflowX: boolean;
  readonly hasOverflowY: boolean;
  readonly overflowXStart: boolean;
  readonly overflowXEnd: boolean;
  readonly overflowYStart: boolean;
  readonly overflowYEnd: boolean;
  readonly cornerHidden: boolean;
  readonly thumbWidth: number;
  readonly thumbHeight: number;
  readonly thumbOffsetX: number;
  readonly thumbOffsetY: number;
  readonly cornerWidth: number;
  readonly cornerHeight: number;
  readonly state: ScrollAreaRootState;
  setViewportElement(el: HTMLElement | null): void;
  setScrollbarElement(orientation: Orientation, el: HTMLElement | null): void;
  setThumbElement(orientation: Orientation, el: HTMLElement | null): void;
  computeThumbPosition(): void;
  handleScroll(): void;
}

export interface ScrollAreaScrollbarContextValue {
  readonly orientation: Orientation;
}

const SCROLL_AREA_ROOT_KEY = Symbol('BaseUIScrollAreaRootContext');
const SCROLL_AREA_BAR_KEY = Symbol('BaseUIScrollAreaScrollbarContext');

export function setScrollAreaRootContext(value: ScrollAreaContextValue): void {
  setContext(SCROLL_AREA_ROOT_KEY, value);
}

export function useScrollAreaRootContext(): ScrollAreaContextValue {
  const ctx = getContext<ScrollAreaContextValue | undefined>(SCROLL_AREA_ROOT_KEY);
  if (!ctx) {
    throw new Error('Base UI: ScrollArea parts must be rendered inside <ScrollArea.Root>.');
  }
  return ctx;
}

export function setScrollAreaScrollbarContext(value: ScrollAreaScrollbarContextValue): void {
  setContext(SCROLL_AREA_BAR_KEY, value);
}

export function useScrollAreaScrollbarContext(): ScrollAreaScrollbarContextValue {
  const ctx = getContext<ScrollAreaScrollbarContextValue | undefined>(SCROLL_AREA_BAR_KEY);
  if (!ctx) {
    throw new Error('Base UI: <ScrollArea.Thumb> must be rendered inside <ScrollArea.Scrollbar>.');
  }
  return ctx;
}
