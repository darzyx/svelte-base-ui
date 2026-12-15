import type { BaseUIComponentProps } from '../types/index.js';
import type { FieldRootState } from '../internals/field-root-context/index.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';

export interface RadioRootState extends FieldRootState {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
}

export interface RadioRootProps<Value = any> extends Omit<
  BaseUIComponentProps<'span', RadioRootState, HTMLElement>,
  'value'
> {
  value: Value;
  disabled?: boolean | undefined;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  nativeButton?: boolean | undefined;
}

export interface RadioIndicatorState extends RadioRootState {
  transitionStatus: TransitionStatus;
}

export interface RadioIndicatorProps extends BaseUIComponentProps<
  'span',
  RadioIndicatorState,
  HTMLSpanElement
> {
  keepMounted?: boolean | undefined;
}
