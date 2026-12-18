import { getContext, setContext } from 'svelte';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import type {
  NumberFieldChangeEventReason,
  NumberFieldRootChangeEventDetails,
  NumberFieldRootCommitEventDetails,
  NumberFieldRootState,
} from './types.js';

export type EventWithOptionalKeyState = {
  altKey?: boolean | undefined;
  shiftKey?: boolean | undefined;
};

export interface IncrementValueParameters {
  direction: 1 | -1;
  currentValue?: number | null | undefined;
  event?: Event | undefined;
  reason: NumberFieldChangeEventReason;
  /**
   * Number of multiples of the directional step to apply. Defaults to one.
   */
  steps?: number | undefined;
}

export const numberFieldStateAttributesMapping: StateAttributesMapping<NumberFieldRootState> = {
  value: () => null,
  inputValue: () => null,
  disabled(value) {
    return value ? { 'data-disabled': '' } : null;
  },
  readOnly(value) {
    return value ? { 'data-readonly': '' } : null;
  },
  required(value) {
    return value ? { 'data-required': '' } : null;
  },
  scrubbing(value) {
    return value ? { 'data-scrubbing': '' } : null;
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

export interface NumberFieldContextValue {
  readonly id: string;
  readonly form: string | undefined;
  readonly name: string | undefined;
  readonly nameProp: string | undefined;
  readonly value: number | null;
  readonly valueRef: { current: number | null };
  readonly inputValue: string;
  readonly inputMode: 'numeric' | 'decimal' | 'text';
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly minWithDefault: number;
  readonly maxWithDefault: number;
  readonly step: number;
  readonly smallStep: number;
  readonly largeStep: number;
  readonly required: boolean;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly allowWheelScrub: boolean;
  readonly snapOnStep: boolean;
  readonly allowOutOfRange: boolean;
  readonly allowNegative: boolean;
  readonly format: Intl.NumberFormatOptions | undefined;
  readonly locale: Intl.LocalesArgument | undefined;
  readonly isScrubbing: boolean;
  readonly state: NumberFieldRootState;
  readonly inputElement: HTMLInputElement | null;
  allowInputSync: boolean;
  lastChangedValue: number | null;
  hasPendingCommit: boolean;
  getStepAmount(event?: EventWithOptionalKeyState): number;
  focusInput(): void;
  setInputElement(el: HTMLInputElement | null): void;
  setInputValue(val: string): void;
  setIsScrubbing(val: boolean): void;
  incrementValue(params: IncrementValueParameters): boolean;
  setValue(
    unvalidatedValue: number | null,
    details: NumberFieldRootChangeEventDetails,
    signedStep?: number,
    steps?: number,
  ): boolean;
  onValueCommitted(nextValue: number | null, eventDetails: NumberFieldRootCommitEventDetails): void;
}

const NUMBER_FIELD_KEY = Symbol('BaseUINumberFieldContext');

export function setNumberFieldContext(value: NumberFieldContextValue): void {
  setContext(NUMBER_FIELD_KEY, value);
}

export function useNumberFieldContext(): NumberFieldContextValue {
  const ctx = getContext<NumberFieldContextValue | undefined>(NUMBER_FIELD_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: NumberFieldRootContext is missing. NumberField parts must be placed within <NumberField.Root>.',
    );
  }
  return ctx;
}
