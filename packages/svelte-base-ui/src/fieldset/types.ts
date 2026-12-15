import type { BaseUIComponentProps } from '../types/index.js';

export interface FieldsetRootState {
  disabled: boolean;
}

export interface FieldsetRootProps extends BaseUIComponentProps<
  'fieldset',
  FieldsetRootState,
  HTMLFieldSetElement
> {
  disabled?: boolean | undefined;
}

export interface FieldsetLegendState {
  disabled: boolean;
}

export interface FieldsetLegendProps extends BaseUIComponentProps<
  'div',
  FieldsetLegendState,
  HTMLDivElement
> {}
