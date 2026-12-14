import { createContext } from 'svelte';
import type { CheckboxRootState } from '../types.js';

const [getCheckboxRootInternal, setCheckboxRootInternal] =
  createContext<() => CheckboxRootState>();

export function setCheckboxRootContext(getState: () => CheckboxRootState): void {
  setCheckboxRootInternal(getState);
}

export function useCheckboxRootContext(): () => CheckboxRootState {
  const ctx = getCheckboxRootInternal();
  if (!ctx) {
    throw new Error(
      'Base UI: CheckboxRootContext is missing. Checkbox parts must be placed within <Checkbox.Root>.',
    );
  }
  return ctx;
}
