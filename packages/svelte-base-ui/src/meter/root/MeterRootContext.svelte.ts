import { createContext } from 'svelte';

export interface MeterRootContextValue {
  readonly formattedValue: string;
  readonly percentageValue: number;
  readonly value: number;
  setLabelId: (id: string | undefined) => void;
}

const [getMeterRootInternal, setMeterRootInternal] = createContext<MeterRootContextValue>();

export function setMeterRootContext(value: MeterRootContextValue): void {
  setMeterRootInternal(value);
}

export function useMeterRootContext(): MeterRootContextValue {
  const ctx = getMeterRootInternal();
  if (!ctx) {
    throw new Error('Base UI: Meter parts must be rendered within Meter.Root.');
  }
  return ctx;
}
