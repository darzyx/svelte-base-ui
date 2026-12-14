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
  const ctx = getSwitchRootInternal();
  if (!ctx) {
    throw new Error('Base UI: Switch.Thumb must be rendered within Switch.Root.');
  }
  return ctx;
}
