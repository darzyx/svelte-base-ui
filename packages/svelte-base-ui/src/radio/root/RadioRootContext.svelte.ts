import { createContext } from 'svelte';
import type { RadioRootState } from '../types.js';

const [getRadioRootInternal, setRadioRootInternal] = createContext<() => RadioRootState>();

export function setRadioRootContext(getState: () => RadioRootState): void {
  setRadioRootInternal(getState);
}

export function useRadioRootContext(): () => RadioRootState {
  try {
    const ctx = getRadioRootInternal();
    if (ctx) {
      return ctx;
    }
  } catch {
    // Svelte's createContext getter throws when the context is absent.
  }
  throw new Error(
    'Base UI: RadioRootContext is missing. Radio parts must be placed within <Radio.Root>.',
  );
}
