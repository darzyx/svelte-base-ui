import type { BaseUIComponentProps, BaseUIGenericEventDetails } from '../types/index.js';
import type { REASONS } from '../internals/reasons.js';
import type { FormValidationMode } from '../internals/form-context/index.js';

export type { FormValidationMode };

export type FormSubmitEventReason = typeof REASONS.none;
export type FormSubmitEventDetails = BaseUIGenericEventDetails<FormSubmitEventReason>;

export interface FormActions {
  validate: (fieldName?: string | undefined) => void;
}

export interface FormState {}

export interface FormProps<FormValues extends Record<string, any> = Record<string, any>>
  extends BaseUIComponentProps<'form', FormState, HTMLFormElement> {
  validationMode?: FormValidationMode | undefined;
  errors?: Record<string, string | string[]> | undefined;
  onFormSubmit?:
    | ((formValues: FormValues, eventDetails: FormSubmitEventDetails) => void)
    | undefined;
}
