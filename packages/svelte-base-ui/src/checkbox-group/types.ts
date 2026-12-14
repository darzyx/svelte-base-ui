import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { FieldRootState } from '../internals/field-root-context/index.js';

export type CheckboxGroupChangeEventReason = typeof REASONS.none;
export type CheckboxGroupChangeEventDetails =
  BaseUIChangeEventDetails<CheckboxGroupChangeEventReason>;

export interface CheckboxGroupState extends FieldRootState {
  disabled: boolean;
}

export interface CheckboxGroupProps
  extends BaseUIComponentProps<'div', CheckboxGroupState, HTMLDivElement> {
  value?: string[] | undefined;
  defaultValue?: string[] | undefined;
  onValueChange?:
    | ((value: string[], eventDetails: CheckboxGroupChangeEventDetails) => void)
    | undefined;
  allValues?: string[] | undefined;
  disabled?: boolean | undefined;
}
