import { createContext } from 'svelte';
import type { RadioRootState } from '../types.js';

const [getRadioRootInternal, setRadioRootInternal] = createContext<() => RadioRootState>();

export function setRadioRootContext(getState: () => RadioRootState): void {
  setRadioRootInternal(getState);
}

export function useRadioRootContext(): () => RadioRootState {
  const ctx = getRadioRootInternal();
  if (!ctx) {
    throw new Error(
      'Base UI: RadioRootContext is missing. Radio parts must be placed within <Radio.Root>.',
    );
  }
  return ctx;
}
