import type { Snippet } from 'svelte';
import type { BaseUIComponentProps, Orientation } from '../types/index.js';

export type OverflowEdgeThreshold =
  | number
  | Partial<{
      xStart: number;
      xEnd: number;
      yStart: number;
      yEnd: number;
    }>;

export interface ScrollAreaRootState {
  scrolling: boolean;
  hasOverflowX: boolean;
  hasOverflowY: boolean;
  overflowXStart: boolean;
  overflowXEnd: boolean;
  overflowYStart: boolean;
  overflowYEnd: boolean;
  cornerHidden: boolean;
}

export interface ScrollAreaRootProps extends BaseUIComponentProps<'div', ScrollAreaRootState> {
  overflowEdgeThreshold?: OverflowEdgeThreshold | undefined;
  children?: Snippet | undefined;
}

export type ScrollAreaViewportState = ScrollAreaRootState;

export interface ScrollAreaViewportProps extends BaseUIComponentProps<
  'div',
  ScrollAreaViewportState
> {
  children?: Snippet | undefined;
}

export type ScrollAreaContentState = ScrollAreaRootState;

export interface ScrollAreaContentProps extends BaseUIComponentProps<
  'div',
  ScrollAreaContentState
> {
  children?: Snippet | undefined;
}

export interface ScrollAreaScrollbarState extends ScrollAreaRootState {
  hovering: boolean;
  scrolling: boolean;
  orientation: Orientation;
}

export interface ScrollAreaScrollbarProps extends BaseUIComponentProps<
  'div',
  ScrollAreaScrollbarState
> {
  orientation?: Orientation | undefined;
  keepMounted?: boolean | undefined;
  children?: Snippet | undefined;
}

export interface ScrollAreaThumbState {
  scrolling: boolean;
  orientation: Orientation;
}

export interface ScrollAreaThumbProps extends BaseUIComponentProps<'div', ScrollAreaThumbState> {
  children?: Snippet | undefined;
}

export type ScrollAreaCornerState = Record<string, never>;

export interface ScrollAreaCornerProps extends BaseUIComponentProps<'div', ScrollAreaCornerState> {
  children?: Snippet | undefined;
}
