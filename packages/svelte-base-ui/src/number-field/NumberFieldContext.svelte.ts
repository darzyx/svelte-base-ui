import { getContext, setContext } from 'svelte';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import type {
  NumberFieldChangeEventReason,
  NumberFieldRootState,
} from './types.js';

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
  readonly value: number | null;
  readonly inputValue: string;
  readonly inputMode: 'numeric' | 'decimal' | 'text';
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly step: number;
  readonly smallStep: number;
  readonly largeStep: number;
  readonly required: boolean;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly allowWheelScrub: boolean;
  readonly snapOnStep: boolean;
  readonly allowOutOfRange: boolean;
  readonly format: Intl.NumberFormatOptions | undefined;
  readonly locale: Intl.LocalesArgument | undefined;
  readonly isScrubbing: boolean;
  readonly state: NumberFieldRootState;
  readonly inputElement: HTMLInputElement | null;
  readonly scrubCursorPosition: { x: number; y: number } | null;
  readonly scrubDirection: 'horizontal' | 'vertical';
  allowInputSync: boolean;
  lastChangedValue: number | null;
  hasPendingCommit: boolean;
  focusInput(): void;
  setInputElement(el: HTMLInputElement | null): void;
  setInputValue(val: string): void;
  setScrubbing(val: boolean): void;
  setScrubCursorPosition(pos: { x: number; y: number } | null): void;
  setScrubDirection(dir: 'horizontal' | 'vertical'): void;
  incrementValue(
    amount: number,
    options: {
      direction: 1 | -1;
      reason: NumberFieldChangeEventReason;
      event?: Event;
      commit?: boolean;
    },
  ): boolean;
  setValue(
    nextValue: number | null,
    options: {
      reason: NumberFieldChangeEventReason;
      event?: Event;
      direction?: 1 | -1;
      commit?: boolean;
    },
  ): { applied: boolean; canceled: boolean; value: number | null };
  commitCurrentValue(reason: NumberFieldChangeEventReason, event?: Event): void;
  syncInputFromValue(): void;
  markTouched(): void;
  setFocused(val: boolean): void;
}

const NUMBER_FIELD_KEY = Symbol('BaseUINumberFieldContext');

export function setNumberFieldContext(value: NumberFieldContextValue): void {
  setContext(NUMBER_FIELD_KEY, value);
}

export function useNumberFieldContext(): NumberFieldContextValue {
  const ctx = getContext<NumberFieldContextValue | undefined>(NUMBER_FIELD_KEY);
  if (!ctx) {
    throw new Error('Base UI: NumberField parts must be rendered inside <NumberField.Root>.');
  }
  return ctx;
}
