import { createContext } from 'svelte';
import type { ProgressRootState } from '../types.js';

export interface ProgressRootContextValue {
  readonly clampedValue: number | null;
  readonly format: Intl.NumberFormatOptions | undefined;
  readonly locale: Intl.LocalesArgument | undefined;
  readonly percentageValue: number | null;
  readonly state: ProgressRootState;
  readonly value: number | null;
  setLabelId: (id: string | undefined) => void;
}

const [getProgressRootInternal, setProgressRootInternal] =
  createContext<ProgressRootContextValue>();

export function setProgressRootContext(value: ProgressRootContextValue): void {
  setProgressRootInternal(value);
}

export function useProgressRootContext(): ProgressRootContextValue {
  let ctx: ProgressRootContextValue | undefined;
  try {
    ctx = getProgressRootInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: ProgressRootContext is missing. Progress parts must be placed within <Progress.Root>.',
    );
  }
  return ctx;
}
