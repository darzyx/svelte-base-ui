import { createContext } from 'svelte';

export interface ListboxGroupContextValue {
  setLabelId: (id: string | undefined) => void;
  clearLabelId: (id: string) => void;
}

const [getListboxGroupContextInternal, setListboxGroupContextInternal] =
  createContext<ListboxGroupContextValue>();

export function setListboxGroupContext(context: ListboxGroupContextValue): void {
  setListboxGroupContextInternal(context);
}

export function useListboxGroupContext(): ListboxGroupContextValue {
  try {
    const context = getListboxGroupContextInternal();
    if (context === undefined) {
      throw new Error();
    }
    return context;
  } catch {
    throw new Error(
      'Base UI: ListboxGroupContext is missing. ListboxGroup parts must be placed within <Listbox.Group>.',
    );
  }
}
