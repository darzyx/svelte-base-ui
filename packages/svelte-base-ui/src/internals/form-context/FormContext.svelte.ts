import { createContext } from 'svelte';

export interface FormFieldRegistration {
  name: string;
  validate: () => Promise<void> | void;
  getValue: () => unknown;
  controlEl: HTMLElement | null;
  getValidityData: () => { state: { valid: boolean | null }; errors: string[] };
}

export interface FormContextValue {
  readonly errors: Record<string, string | string[]>;
  readonly submitAttempted: boolean;
  readonly validationMode: 'onSubmit' | 'onBlur' | 'onChange';
  clearErrors: (name: string | undefined) => void;
  registerField: (id: string, field: FormFieldRegistration) => () => void;
}

const DEFAULT_FORM_CONTEXT: FormContextValue = {
  errors: {},
  submitAttempted: false,
  validationMode: 'onSubmit',
  clearErrors: () => {},
  registerField: () => () => {},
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
