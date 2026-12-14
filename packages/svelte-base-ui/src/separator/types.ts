import type { BaseUIComponentProps } from '../types/index.js';

export type Orientation = 'horizontal' | 'vertical';

export interface SeparatorState {
  orientation: Orientation;
}

export interface SeparatorProps
  extends BaseUIComponentProps<'div', SeparatorState, HTMLDivElement> {
  orientation?: Orientation | undefined;
}
