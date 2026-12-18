import { createContext } from 'svelte';
import type { FieldValidation } from '../internals/field-root-context/index.js';
import type { RadioGroupChangeEventDetails } from './types.js';

export interface RadioGroupContextValue<Value = any> {
  readonly disabled: boolean | undefined;
  readonly readOnly: boolean | undefined;
  readonly required: boolean | undefined;
  readonly form: string | undefined;
  readonly name: string | undefined;
  readonly checkedValue: Value | undefined;
  setCheckedValue: (value: Value, eventDetails: RadioGroupChangeEventDetails) => void;
  readonly touched: boolean;
  setTouched: (value: boolean) => void;
  readonly validation: FieldValidation;
  registerInputRef: (input: HTMLInputElement | null) => (() => void) | void;
  syncTabStop: (triggerEl?: HTMLElement | null) => void;
}

const [getRadioGroupInternal, setRadioGroupInternal] = createContext<RadioGroupContextValue>();

export function setRadioGroupContext<Value = any>(value: RadioGroupContextValue<Value>): void {
  setRadioGroupInternal(value as RadioGroupContextValue);
}

export function useRadioGroupContext(): RadioGroupContextValue | undefined {
  try {
    return getRadioGroupInternal();
  } catch {
    return undefined;
  }
}
