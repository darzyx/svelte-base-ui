import type { Snippet } from 'svelte';
import type { HTMLInputAttributes } from 'svelte/elements';
import type {
  BaseUIChangeEventDetails,
  BaseUIGenericEventDetails,
} from '../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../internals/reasons.js';
import type { FieldRootState } from '../field/types.js';
import type { BaseUIComponentProps } from '../types/index.js';
import type { OTPValidationType } from './otp.js';

export type { OTPValidationType };

export type OTPFieldRootChangeEventReason =
  | typeof REASONS.inputChange
  | typeof REASONS.inputClear
  | typeof REASONS.inputPaste
  | typeof REASONS.keyboard;

export type OTPFieldRootChangeEventDetails =
  BaseUIChangeEventDetails<OTPFieldRootChangeEventReason>;

export type OTPFieldRootInvalidEventReason =
  | typeof REASONS.inputChange
  | typeof REASONS.inputPaste;

export type OTPFieldRootInvalidEventDetails =
  BaseUIGenericEventDetails<OTPFieldRootInvalidEventReason>;

export type OTPFieldRootCompleteEventReason =
  | typeof REASONS.inputChange
  | typeof REASONS.inputPaste;

export type OTPFieldRootCompleteEventDetails =
  BaseUIGenericEventDetails<OTPFieldRootCompleteEventReason>;

export interface OTPFieldRootState extends FieldRootState {
  complete: boolean;
  disabled: boolean;
  length: number;
  readOnly: boolean;
  required: boolean;
  value: string;
}

export interface OTPFieldRootProps extends BaseUIComponentProps<'div', OTPFieldRootState> {
  id?: string | undefined;
  autoComplete?: string | undefined;
  form?: string | undefined;
  length: number;
  autoSubmit?: boolean | undefined;
  mask?: boolean | undefined;
  inputMode?: HTMLInputAttributes['inputmode'] | undefined;
  validationType?: OTPValidationType | undefined;
  normalizeValue?: ((value: string) => string) | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  name?: string | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?:
    | ((value: string, eventDetails: OTPFieldRootChangeEventDetails) => void)
    | undefined;
  onValueInvalid?:
    | ((value: string, eventDetails: OTPFieldRootInvalidEventDetails) => void)
    | undefined;
  onValueComplete?:
    | ((value: string, eventDetails: OTPFieldRootCompleteEventDetails) => void)
    | undefined;
  children?: Snippet | undefined;
}

export interface OTPFieldInputState extends OTPFieldRootState {
  index: number;
  slotValue: string;
}

export interface OTPFieldInputProps extends Omit<
  BaseUIComponentProps<'input', OTPFieldInputState>,
  'value' | 'defaultValue'
> {}
