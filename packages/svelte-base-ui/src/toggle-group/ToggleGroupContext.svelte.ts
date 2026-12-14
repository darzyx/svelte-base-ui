import { createContext } from 'svelte';
import type { ToggleGroupChangeEventDetails } from './types.js';

export interface ToggleGroupContextValue<Value extends string = string> {
  readonly value: readonly Value[];
  setGroupValue: (
    newValue: Value,
    nextPressed: boolean,
    eventDetails: ToggleGroupChangeEventDetails,
  ) => void;
  readonly disabled: boolean;
  readonly isValueInitialized: boolean;
}

const [getToggleGroupInternal, setToggleGroupInternal] = createContext<ToggleGroupContextValue>();

export function setToggleGroupContext<Value extends string = string>(
  value: ToggleGroupContextValue<Value>,
): void {
  setToggleGroupInternal(value as unknown as ToggleGroupContextValue);
}

export function useToggleGroupContext(): ToggleGroupContextValue | undefined {
  try {
    return getToggleGroupInternal();
  } catch {
    return undefined;
  }
}
