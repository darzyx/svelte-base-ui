import { getContext, setContext } from 'svelte';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import type { Orientation } from '../types/index.js';
import type { ScrollAreaRootState } from './types.js';

export interface ScrollAreaCoords {
  x: number;
  y: number;
}

export interface ScrollAreaHiddenState {
  x: boolean;
  y: boolean;
  corner: boolean;
}

export interface ScrollAreaOverflowEdges {
  xStart: boolean;
  xEnd: boolean;
  yStart: boolean;
  yEnd: boolean;
}

export interface ScrollAreaOverflowEdgeThresholdNormalized {
  xStart: number;
  xEnd: number;
  yStart: number;
  yEnd: number;
}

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
  readonly rootId: string;
  readonly hovering: boolean;
  readonly scrollingX: boolean;
  readonly scrollingY: boolean;
  readonly touchModality: boolean;
  readonly hasMeasuredScrollbar: boolean;
  readonly hiddenX: boolean;
  readonly hiddenY: boolean;
  readonly cornerHidden: boolean;
  readonly hasOverflowX: boolean;
  readonly hasOverflowY: boolean;
  readonly overflowXStart: boolean;
  readonly overflowXEnd: boolean;
  readonly overflowYStart: boolean;
  readonly overflowYEnd: boolean;
  readonly thumbWidth: number;
  readonly thumbHeight: number;
  readonly cornerWidth: number;
  readonly cornerHeight: number;
  readonly overflowEdgeThreshold: ScrollAreaOverflowEdgeThresholdNormalized;
  readonly state: ScrollAreaRootState;
  readonly viewportRef: { current: HTMLElement | null };
  readonly scrollbarYRef: { current: HTMLElement | null };
  readonly scrollbarXRef: { current: HTMLElement | null };
  readonly thumbYRef: { current: HTMLElement | null };
  readonly thumbXRef: { current: HTMLElement | null };
  readonly cornerRef: { current: HTMLElement | null };
  setHovering(value: boolean): void;
  setHasMeasuredScrollbar(value: boolean): void;
  setCornerSize(width: number, height: number): void;
  setThumbSize(width: number, height: number): void;
  setHiddenState(next: ScrollAreaHiddenState): void;
  setOverflowEdges(next: ScrollAreaOverflowEdges): void;
  handlePointerDown(event: PointerEvent): void;
  handlePointerMove(event: PointerEvent): void;
  handlePointerUp(event: PointerEvent): void;
  handleScroll(scrollPosition: ScrollAreaCoords): void;
  disableViewportSnap(): void;
}

export interface ScrollAreaViewportContextValue {
  computeThumbPosition(): void;
}

export interface ScrollAreaScrollbarContextValue {
  readonly orientation: Orientation;
}

const SCROLL_AREA_ROOT_KEY = Symbol('BaseUIScrollAreaRootContext');
const SCROLL_AREA_VIEWPORT_KEY = Symbol('BaseUIScrollAreaViewportContext');
const SCROLL_AREA_BAR_KEY = Symbol('BaseUIScrollAreaScrollbarContext');

export function setScrollAreaRootContext(value: ScrollAreaContextValue): void {
  setContext(SCROLL_AREA_ROOT_KEY, value);
}

export function useScrollAreaRootContext(): ScrollAreaContextValue {
  const ctx = getContext<ScrollAreaContextValue | undefined>(SCROLL_AREA_ROOT_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ScrollAreaRootContext is missing. ScrollArea parts must be placed within <ScrollArea.Root>.',
    );
  }
  return ctx;
}

export function setScrollAreaViewportContext(value: ScrollAreaViewportContextValue): void {
  setContext(SCROLL_AREA_VIEWPORT_KEY, value);
}

export function useScrollAreaViewportContext(): ScrollAreaViewportContextValue {
  const ctx = getContext<ScrollAreaViewportContextValue | undefined>(SCROLL_AREA_VIEWPORT_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ScrollAreaViewportContext missing. ScrollAreaViewport parts must be placed within <ScrollArea.Viewport>.',
    );
  }
  return ctx;
}

export function setScrollAreaScrollbarContext(value: ScrollAreaScrollbarContextValue): void {
  setContext(SCROLL_AREA_BAR_KEY, value);
}

export function useScrollAreaScrollbarContext(): ScrollAreaScrollbarContextValue {
  const ctx = getContext<ScrollAreaScrollbarContextValue | undefined>(SCROLL_AREA_BAR_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ScrollAreaScrollbarContext is missing. ScrollAreaScrollbar parts must be placed within <ScrollArea.Scrollbar>.',
    );
  }
  return ctx;
}
