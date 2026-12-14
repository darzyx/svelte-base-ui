import { createContext } from 'svelte';

export interface ToolbarGroupContextValue {
  readonly disabled: boolean;
}

const [getToolbarGroupInternal, setToolbarGroupInternal] =
  createContext<ToolbarGroupContextValue>();

export function setToolbarGroupContext(value: ToolbarGroupContextValue): void {
  setToolbarGroupInternal(value);
}

export function useToolbarGroupContext(): ToolbarGroupContextValue | undefined {
  try {
    return getToolbarGroupInternal();
  } catch {
    return undefined;
  }
}
