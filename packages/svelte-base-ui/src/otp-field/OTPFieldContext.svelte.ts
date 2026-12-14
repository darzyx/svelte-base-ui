import { getContext, setContext } from 'svelte';
import type { HTMLInputAttributes } from 'svelte/elements';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import type {
  OTPFieldInputState,
  OTPFieldRootChangeEventDetails,
  OTPFieldRootInvalidEventDetails,
  OTPFieldRootState,
  OTPValidationType,
} from './types.js';

export const otpRootStateAttributesMapping: StateAttributesMapping<OTPFieldRootState> = {
  length: () => null,
  value: () => null,
  complete(value) {
    return value ? { 'data-complete': '' } : null;
  },
  disabled(value) {
    return value ? { 'data-disabled': '' } : null;
  },
  readOnly(value) {
    return value ? { 'data-readonly': '' } : null;
  },
  required(value) {
    return value ? { 'data-required': '' } : null;
  },
  valid(value) {
    if (value === true) return { 'data-valid': '' };
    if (value === false) return { 'data-invalid': '' };
    return null;
  },
  touched(value) {
    return value ? { 'data-touched': '' } : null;
  },
  dirty(value) {
    return value ? { 'data-dirty': '' } : null;
  },
  filled(value) {
    return value ? { 'data-filled': '' } : null;
  },
  focused(value) {
    return value ? { 'data-focused': '' } : null;
  },
};

export const otpInputStateAttributesMapping: StateAttributesMapping<OTPFieldInputState> = {
  ...otpRootStateAttributesMapping,
  index: () => null,
  slotValue: () => null,
  filled(value) {
    return value ? { 'data-filled': '' } : null;
  },
};

export interface OTPFieldContextValue {
  readonly autoComplete: string;
  readonly activeIndex: number;
  readonly disabled: boolean;
  readonly form: string | undefined;
  readonly inputMode: HTMLInputAttributes['inputmode'] | undefined;
  readonly inputAriaLabelledBy: string | undefined;
  readonly invalid: boolean;
  readonly length: number;
  readonly mask: boolean;
  readonly pattern: string | undefined;
  readonly readOnly: boolean;
  readonly required: boolean;
  readonly normalizeValue: ((value: string) => string) | undefined;
  readonly validationType: OTPValidationType;
  readonly value: string;
  readonly state: OTPFieldRootState;
  getInputId(index: number): string | undefined;
  assignRenderIndex(): number;
  registerInput(element: HTMLInputElement): { getIndex: () => number; unregister: () => void };
  focusInput(index: number): void;
  queueFocusInput(index: number, nextValue: string): void;
  handleInputFocus(index: number, event: FocusEvent): void;
  handleInputBlur(event: FocusEvent): void;
  setValue(nextValue: string, details: OTPFieldRootChangeEventDetails): string | null;
  reportValueInvalid(invalidValue: string, details: OTPFieldRootInvalidEventDetails): void;
  setFocused(val: boolean): void;
}

const OTP_FIELD_KEY = Symbol('BaseUIOTPFieldContext');

export function setOTPFieldContext(value: OTPFieldContextValue): void {
  setContext(OTP_FIELD_KEY, value);
}

export function useOTPFieldContext(): OTPFieldContextValue {
  const ctx = getContext<OTPFieldContextValue | undefined>(OTP_FIELD_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: OTPFieldRootContext is missing. OTPField parts must be placed within <OTPField.Root>.',
    );
  }
  return ctx;
}
