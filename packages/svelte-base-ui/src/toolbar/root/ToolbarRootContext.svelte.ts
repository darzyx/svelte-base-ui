import { createContext } from 'svelte';
import type { ToolbarRootOrientation } from '../types.js';

export interface ToolbarRootContextValue {
  readonly disabled: boolean;
  readonly orientation: ToolbarRootOrientation;
}

const [getToolbarRootInternal, setToolbarRootInternal] = createContext<ToolbarRootContextValue>();

export function setToolbarRootContext(value: ToolbarRootContextValue): void {
  setToolbarRootInternal(value);
}

export function useToolbarRootContext(optional: true): ToolbarRootContextValue | undefined;
export function useToolbarRootContext(optional?: false): ToolbarRootContextValue;
export function useToolbarRootContext(
  optional: boolean = false,
): ToolbarRootContextValue | undefined {
  let ctx: ToolbarRootContextValue | undefined;
  try {
    ctx = getToolbarRootInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: ToolbarRootContext is missing. Toolbar parts must be placed within <Toolbar.Root>.',
    );
  }
  return ctx;
}
