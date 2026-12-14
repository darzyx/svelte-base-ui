import { createContext } from 'svelte';
import type { CheckboxRootState } from '../types.js';

const [getCheckboxRootInternal, setCheckboxRootInternal] =
  createContext<() => CheckboxRootState>();

export function setCheckboxRootContext(getState: () => CheckboxRootState): void {
  setCheckboxRootInternal(getState);
}

export function useCheckboxRootContext(): () => CheckboxRootState {
  try {
    const ctx = getCheckboxRootInternal();
    if (ctx) {
      return ctx;
    }
  } catch {
    // Svelte's createContext getter throws when the context is absent.
  }
  throw new Error(
    'Base UI: CheckboxRootContext is missing. Checkbox parts must be placed within <Checkbox.Root>.',
  );
}
