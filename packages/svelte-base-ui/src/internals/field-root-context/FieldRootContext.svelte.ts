import { createContext } from 'svelte';
import { NOOP } from '../noop.js';
import type { HTMLProps } from '../../types/index.js';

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

export interface RegisteredInput {
  controlRef: { current: HTMLElement | null };
  value: string | undefined;
}

export type RegisteredInputs = Map<HTMLInputElement, RegisteredInput>;

export interface FieldControlRegistration {
  controlRef: { current: HTMLElement | null };
  id: string | undefined;
  name?: string | undefined;
  value: unknown;
  getValue?: (() => unknown) | undefined;
}

export interface FieldValidation {
  commit: (value: unknown, revalidate?: boolean) => Promise<void> | void;
  change: (value: unknown, cancelPending?: boolean) => void;
  getInputValidationProps: (props?: HTMLProps) => HTMLProps;
  getValidationProps: (disabled: boolean, props?: HTMLProps) => HTMLProps;
  inputRef: { current: HTMLInputElement | null };
  registeredInputs: RegisteredInputs;
  registerInput: (element: HTMLInputElement, registration: RegisteredInput) => () => void;
  getInputControl: () => HTMLElement | null;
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
  readonly focusOwnerRef: { current: unknown };
  setTouched: (value: boolean) => void;
  setDirty: (value: boolean) => void;
  setFilled: (value: boolean) => void;
  setFocused: (value: boolean) => void;
  registerFieldControl: (
    source: symbol,
    registration: FieldControlRegistration | undefined,
  ) => void;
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
    commit: NOOP,
    change: NOOP,
    getInputValidationProps: (props = {}) => props,
    getValidationProps: (_disabled: boolean, props = {}) => props,
    inputRef: { current: null },
    registeredInputs: new Map(),
    registerInput: () => NOOP,
    getInputControl: () => null,
  },
  focusOwnerRef: { current: undefined },
  setTouched: NOOP,
  setDirty: NOOP,
  setFilled: NOOP,
  setFocused: NOOP,
  registerFieldControl: NOOP,
};

/**
 * Whether an input participates in the surrounding Base UI Form.
 */
export function isEligibleInput(
  input: HTMLInputElement,
  formElement: HTMLFormElement | null,
): boolean {
  if (input.matches(':disabled')) {
    return false;
  }

  if (!formElement || input.form === formElement) {
    return true;
  }

  return input.form === null && !input.hasAttribute('form');
}

const [getFieldRootInternal, setFieldRootInternal] = createContext<FieldRootContextValue>();

export function setFieldRootContext(value: FieldRootContextValue): void {
  setFieldRootInternal(value);
}

export function useFieldRootContext(optional = true): FieldRootContextValue {
  try {
    const ctx = getFieldRootInternal();
    if (!ctx && !optional) {
      throw new Error(
        'Base UI: FieldRootContext is missing. Field parts must be placed within <Field.Root>.',
      );
    }
    return ctx ?? DEFAULT_FIELD_ROOT_CONTEXT;
  } catch (err) {
    if (!optional) {
      throw err;
    }
    return DEFAULT_FIELD_ROOT_CONTEXT;
  }
}
