import { createContext } from 'svelte';
import type { ProgressRootState } from '../types.js';

export interface ProgressRootContextValue {
  readonly formattedValue: string;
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
  const ctx = getProgressRootInternal();
  if (!ctx) {
    throw new Error('Base UI: Progress parts must be rendered within Progress.Root.');
  }
  return ctx;
}
