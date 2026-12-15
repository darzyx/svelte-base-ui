import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { FieldRootState } from '../internals/field-root-context/index.js';
import type { TransitionStatus } from '../internals/stateAttributesMapping.js';

export type CheckboxRootChangeEventReason = typeof REASONS.none;
export type CheckboxRootChangeEventDetails =
  BaseUIChangeEventDetails<CheckboxRootChangeEventReason>;

export interface CheckboxRootState extends FieldRootState {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  indeterminate: boolean;
}

export interface CheckboxRootProps extends Omit<
  BaseUIComponentProps<'span', CheckboxRootState, HTMLElement>,
  'onchange' | 'value'
> {
  id?: string | undefined;
  name?: string | undefined;
  form?: string | undefined;
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  disabled?: boolean | undefined;
  onCheckedChange?:
    ((checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => void) | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  indeterminate?: boolean | undefined;
  inputRef?: HTMLInputElement | null | undefined;
  parent?: boolean | undefined;
  uncheckedValue?: string | undefined;
  value?: string | undefined;
  nativeButton?: boolean | undefined;
}

export interface CheckboxIndicatorState extends CheckboxRootState {
  transitionStatus: TransitionStatus;
}

export interface CheckboxIndicatorProps extends BaseUIComponentProps<
  'span',
  CheckboxIndicatorState,
  HTMLSpanElement
> {
  keepMounted?: boolean | undefined;
}
