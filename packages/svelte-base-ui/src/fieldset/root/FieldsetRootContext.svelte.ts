import { createContext } from 'svelte';

export interface FieldsetRootContextValue {
  readonly legendId: string | undefined;
  setLegendId: (id: string | undefined) => void;
  readonly disabled: boolean;
}

const [getFieldsetRootInternal, setFieldsetRootInternal] =
  createContext<FieldsetRootContextValue>();

export function setFieldsetRootContext(value: FieldsetRootContextValue): void {
  setFieldsetRootInternal(value);
}

export function useFieldsetRootContext(optional: true): FieldsetRootContextValue | undefined;
export function useFieldsetRootContext(optional?: false): FieldsetRootContextValue;
export function useFieldsetRootContext(
  optional: boolean = false,
): FieldsetRootContextValue | undefined {
  try {
    const ctx = getFieldsetRootInternal();
    if (!ctx && !optional) {
      throw new Error(
        'Base UI: FieldsetRootContext is missing. Fieldset parts must be placed within <Fieldset.Root>.',
      );
    }
    return ctx;
  } catch {
    if (optional) return undefined;
    throw new Error(
      'Base UI: FieldsetRootContext is missing. Fieldset parts must be placed within <Fieldset.Root>.',
    );
  }
}
