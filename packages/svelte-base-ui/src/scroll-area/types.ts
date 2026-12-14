import type { Snippet } from 'svelte';
import type { BaseUIComponentProps, Orientation } from '../types/index.js';

export type OverflowEdgeThreshold =
  | number
  | {
      xStart?: number | undefined;
      xEnd?: number | undefined;
      yStart?: number | undefined;
      yEnd?: number | undefined;
    };

export interface ScrollAreaRootState {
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

export interface ScrollAreaViewportState {
  hasOverflowX: boolean;
  hasOverflowY: boolean;
  overflowXStart: boolean;
  overflowXEnd: boolean;
  overflowYStart: boolean;
  overflowYEnd: boolean;
  cornerHidden: boolean;
}

export interface ScrollAreaViewportProps extends BaseUIComponentProps<
  'div',
  ScrollAreaViewportState
> {
  children?: Snippet | undefined;
}

export interface ScrollAreaContentProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}

export interface ScrollAreaScrollbarState {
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
  orientation: Orientation;
}

export interface ScrollAreaThumbProps extends BaseUIComponentProps<'div', ScrollAreaThumbState> {
  children?: Snippet | undefined;
}

export interface ScrollAreaCornerProps extends BaseUIComponentProps<'div', Record<string, never>> {
  children?: Snippet | undefined;
}
