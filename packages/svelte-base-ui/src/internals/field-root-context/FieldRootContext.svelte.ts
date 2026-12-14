import { createContext } from 'svelte';

export interface FieldValidityData {
  state: {
    badInput: boolean;
    customError: boolean;
    patternMismatch: boolean;
    rangeOverflow: boolean;
    rangeUnderflow: boolean;
    stepMismatch: boolean;
    tooLong: boolean;
    tooShort: boolean;
    typeMismatch: boolean;
    valueMissing: boolean;
    valid: boolean | null;
  };
  error: string;
  errors: string[];
  value: unknown;
  initialValue: unknown;
}

export interface FieldRootState {
  disabled: boolean;
  touched: boolean;
  dirty: boolean;
  valid: boolean | null;
  filled: boolean;
  focused: boolean;
}

export interface FieldValidation {
  commit: (value: unknown, revalidate?: boolean) => Promise<void> | void;
  getInputValidationProps: (props?: Record<string, any>) => Record<string, any>;
  getValidationProps: (props?: Record<string, any>) => Record<string, any>;
  inputRef: { current: HTMLElement | null };
}

export interface FieldRootContextValue {
  readonly invalid: boolean | undefined;
  readonly name: string | undefined;
  readonly disabled: boolean;
  readonly touched: boolean;
  readonly dirty: boolean;
  readonly filled: boolean;
  readonly focused: boolean;
  readonly valid: boolean | null;
  readonly state: FieldRootState;
  readonly validityData: FieldValidityData;
  readonly validationMode: 'onSubmit' | 'onBlur' | 'onChange';
  readonly shouldValidateOnChange: () => boolean;
  readonly validation: FieldValidation;
  setTouched: (value: boolean) => void;
  setDirty: (value: boolean) => void;
  setFilled: (value: boolean) => void;
  setFocused: (value: boolean) => void;
  setCodependentRefs: (name: string, refs: unknown) => void;
  registerControl: (element: HTMLElement | null, options?: { getValue?: () => unknown }) => void;
}

export const DEFAULT_VALIDITY_STATE: FieldValidityData['state'] = {
  badInput: false,
  customError: false,
  patternMismatch: false,
  rangeOverflow: false,
  rangeUnderflow: false,
  stepMismatch: false,
  tooLong: false,
  tooShort: false,
  typeMismatch: false,
  valueMissing: false,
  valid: null,
};

export const DEFAULT_FIELD_ROOT_CONTEXT: FieldRootContextValue = {
  invalid: undefined,
  name: undefined,
  disabled: false,
  touched: false,
  dirty: false,
  filled: false,
  focused: false,
  valid: null,
  state: {
    disabled: false,
    touched: false,
    dirty: false,
    valid: null,
    filled: false,
    focused: false,
  },
  validityData: {
    state: DEFAULT_VALIDITY_STATE,
    error: '',
    errors: [],
    value: null,
    initialValue: null,
  },
  validationMode: 'onSubmit',
  shouldValidateOnChange: () => false,
  validation: {
    commit: () => {},
    getInputValidationProps: (props = {}) => props,
    getValidationProps: (props = {}) => props,
    inputRef: { current: null },
  },
  setTouched: () => {},
  setDirty: () => {},
  setFilled: () => {},
  setFocused: () => {},
  setCodependentRefs: () => {},
  registerControl: () => {},
};

const [getFieldRootInternal, setFieldRootInternal] = createContext<FieldRootContextValue>();

export function setFieldRootContext(value: FieldRootContextValue): void {
  setFieldRootInternal(value);
}

export function useFieldRootContext(): FieldRootContextValue {
  try {
    return getFieldRootInternal() ?? DEFAULT_FIELD_ROOT_CONTEXT;
  } catch {
    return DEFAULT_FIELD_ROOT_CONTEXT;
  }
}
