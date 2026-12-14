import { createContext } from 'svelte';

export interface FieldItemContextValue {
  readonly disabled: boolean;
}

const DEFAULT_FIELD_ITEM_CONTEXT: FieldItemContextValue = {
  disabled: false,
};

const [getFieldItemInternal, setFieldItemInternal] = createContext<FieldItemContextValue>();

export function setFieldItemContext(value: FieldItemContextValue): void {
  setFieldItemInternal(value);
}

export function useFieldItemContext(): FieldItemContextValue {
  try {
    return getFieldItemInternal() ?? DEFAULT_FIELD_ITEM_CONTEXT;
  } catch {
    return DEFAULT_FIELD_ITEM_CONTEXT;
  }
}
