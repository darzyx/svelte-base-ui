import { createContext } from 'svelte';
import type { FieldValidation } from '../internals/field-root-context/index.js';
import type { LabelableContextValue } from '../internals/labelable-provider/index.js';
import type { CheckboxGroupParentController } from './createCheckboxGroupParent.svelte.js';
import type { CheckboxGroupChangeEventDetails } from './types.js';

export interface CheckboxGroupContextValue {
  readonly value: string[];
  readonly defaultValue: string[] | undefined;
  setValue: (value: string[], eventDetails: CheckboxGroupChangeEventDetails) => void;
  readonly allValues: string[] | undefined;
  readonly parent: CheckboxGroupParentController;
  readonly disabled: boolean;
  readonly validation: FieldValidation;
  registerControlId: LabelableContextValue['registerControlId'];
}

const [getCheckboxGroupInternal, setCheckboxGroupInternal] =
  createContext<CheckboxGroupContextValue>();

export function setCheckboxGroupContext(value: CheckboxGroupContextValue): void {
  setCheckboxGroupInternal(value);
}

export function useCheckboxGroupContext(): CheckboxGroupContextValue | undefined {
  try {
    return getCheckboxGroupInternal();
  } catch {
    return undefined;
  }
}
