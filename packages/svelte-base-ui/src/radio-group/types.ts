import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { FieldRootState } from '../internals/field-root-context/index.js';

export type RadioGroupChangeEventReason = typeof REASONS.none;
export type RadioGroupChangeEventDetails = BaseUIChangeEventDetails<RadioGroupChangeEventReason>;

export interface RadioGroupState extends FieldRootState {
  readOnly: boolean;
  required: boolean;
}

export interface RadioGroupProps<Value = any> extends Omit<
  BaseUIComponentProps<'div', RadioGroupState, HTMLDivElement>,
  'value'
> {
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  form?: string | undefined;
  value?: Value | undefined;
  defaultValue?: Value | undefined;
  onValueChange?: ((value: Value, eventDetails: RadioGroupChangeEventDetails) => void) | undefined;
  inputRef?: HTMLInputElement | null | undefined;
}
