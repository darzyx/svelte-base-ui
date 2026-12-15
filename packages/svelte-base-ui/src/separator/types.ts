import type { BaseUIComponentProps, Orientation } from '../types/index.js';

export type { Orientation };

export interface SeparatorState {
  orientation: Orientation;
}

export interface SeparatorProps extends BaseUIComponentProps<
  'div',
  SeparatorState,
  HTMLDivElement
> {
  orientation?: Orientation | undefined;
}
