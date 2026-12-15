import type { Snippet } from 'svelte';
import type { BaseUIChangeEventDetails, BaseUIComponentProps } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { FieldRootState, FieldValidityData } from '../internals/field-root-context/index.js';
import type { FormValidationMode } from '../internals/form-context/index.js';

export type { FieldRootState, FieldValidityData };

export interface FieldRootActions {
  validate: () => void;
}

export interface FieldRootProps extends BaseUIComponentProps<
  'div',
  FieldRootState,
  HTMLDivElement
> {
  disabled?: boolean | undefined;
  name?: string | undefined;
  validate?:
    | ((
        value: unknown,
        formValues: Record<string, any>,
      ) => string | string[] | null | void | Promise<string | string[] | null | void>)
    | undefined;
  validationMode?: FormValidationMode | undefined;
  validationDebounceTime?: number | undefined;
  invalid?: boolean | undefined;
  dirty?: boolean | undefined;
  touched?: boolean | undefined;
}

export interface FieldLabelProps extends BaseUIComponentProps<
  'label',
  FieldRootState,
  HTMLElement
> {
  nativeLabel?: boolean | undefined;
}

export interface FieldDescriptionProps extends BaseUIComponentProps<
  'p',
  FieldRootState,
  HTMLParagraphElement
> {}

export type FieldErrorMatch =
  | boolean
  | 'badInput'
  | 'customError'
  | 'patternMismatch'
  | 'rangeOverflow'
  | 'rangeUnderflow'
  | 'stepMismatch'
  | 'tooLong'
  | 'tooShort'
  | 'typeMismatch'
  | 'valueMissing'
  | 'valid';

export interface FieldErrorState extends FieldRootState {
  transitionStatus: TransitionStatus;
}

export interface FieldErrorProps extends BaseUIComponentProps<
  'div',
  FieldErrorState,
  HTMLDivElement
> {
  match?: FieldErrorMatch | undefined;
  forceShow?: boolean | undefined;
}

export type FieldControlChangeEventReason = typeof REASONS.none;
export type FieldControlChangeEventDetails =
  BaseUIChangeEventDetails<FieldControlChangeEventReason>;

export interface FieldControlState extends FieldRootState {}

export interface FieldControlProps<El extends HTMLElement = HTMLElement> extends Omit<
  BaseUIComponentProps<'input', FieldControlState, El>,
  'value'
> {
  value?: string | number | readonly string[] | undefined;
  defaultValue?: string | number | readonly string[] | undefined;
  onValueChange?:
    ((value: string, eventDetails: FieldControlChangeEventDetails) => void) | undefined;
}

export interface FieldValidityState extends Omit<FieldValidityData, 'state'> {
  validity: FieldValidityData['state'];
  transitionStatus: TransitionStatus;
}

export interface FieldValidityProps {
  children: Snippet<[validity: FieldValidityState]>;
}

export interface FieldItemState extends FieldRootState {}

export interface FieldItemProps extends BaseUIComponentProps<
  'div',
  FieldItemState,
  HTMLDivElement
> {
  disabled?: boolean | undefined;
}
