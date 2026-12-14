import { createContext } from 'svelte';
import type { FieldRootState } from '../../internals/field-root-context/index.js';

export interface SwitchRootState extends FieldRootState {
  checked: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
}

const [getSwitchRootInternal, setSwitchRootInternal] = createContext<() => SwitchRootState>();

export function setSwitchRootContext(getState: () => SwitchRootState): void {
  setSwitchRootInternal(getState);
}

export function useSwitchRootContext(): () => SwitchRootState {
  try {
    const ctx = getSwitchRootInternal();
    if (ctx) {
      return ctx;
    }
  } catch {
    // Svelte's createContext getter throws when the context is absent.
  }
  throw new Error(
    'Base UI: SwitchRootContext is missing. Switch parts must be placed within <Switch.Root>.',
  );
}
