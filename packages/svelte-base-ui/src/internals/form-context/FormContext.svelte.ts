import { createContext } from 'svelte';

export type FormValidationMode = 'onSubmit' | 'onBlur' | 'onChange';

export interface FormFieldRegistration {
  name: string | undefined;
  validate: () => Promise<void> | void;
  getValue: () => unknown;
  getControlEl: () => HTMLElement | null;
  getValidityData: () => { state: { valid: boolean | null }; errors: string[] };
}

export interface FormContextValue {
  readonly errors: Record<string, string | string[]>;
  readonly submitCount: number;
  readonly validationMode: FormValidationMode;
  readonly elementRef: { current: HTMLFormElement | null };
  clearErrors: (name: string | undefined) => void;
  registerField: (id: string, field: FormFieldRegistration) => () => void;
  getFormValues: () => Record<string, any>;
}

const DEFAULT_FORM_CONTEXT: FormContextValue = {
  errors: {},
  submitCount: 0,
  validationMode: 'onSubmit',
  elementRef: { current: null },
  clearErrors: () => {},
  registerField: () => () => {},
  getFormValues: () => ({}),
};

const [getFormInternal, setFormInternal] = createContext<FormContextValue>();

export function setFormContext(value: FormContextValue): void {
  setFormInternal(value);
}

export function useFormContext(): FormContextValue {
  try {
    return getFormInternal() ?? DEFAULT_FORM_CONTEXT;
  } catch {
    return DEFAULT_FORM_CONTEXT;
  }
}
