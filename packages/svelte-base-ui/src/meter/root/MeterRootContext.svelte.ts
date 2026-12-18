import { createContext } from 'svelte';

export interface MeterRootContextValue {
  readonly clampedValue: number;
  readonly format: Intl.NumberFormatOptions | undefined;
  readonly locale: Intl.LocalesArgument | undefined;
  readonly percentageValue: number;
  readonly value: number;
  setLabelId: (id: string | undefined) => void;
}

const [getMeterRootInternal, setMeterRootInternal] = createContext<MeterRootContextValue>();

export function setMeterRootContext(value: MeterRootContextValue): void {
  setMeterRootInternal(value);
}

export function useMeterRootContext(): MeterRootContextValue {
  let ctx: MeterRootContextValue | undefined;
  try {
    ctx = getMeterRootInternal();
  } catch {
    ctx = undefined;
  }
  if (!ctx) {
    throw new Error(
      'Base UI: MeterRootContext is missing. Meter parts must be placed within <Meter.Root>.',
    );
  }
  return ctx;
}
