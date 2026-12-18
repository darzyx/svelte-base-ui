import { createContext } from 'svelte';

export interface ListboxItemContextValue {
  readonly selected: boolean;
}

const [getListboxItemContextInternal, setListboxItemContextInternal] =
  createContext<ListboxItemContextValue>();

export function setListboxItemContext(context: ListboxItemContextValue): void {
  setListboxItemContextInternal(context);
}

export function useListboxItemContext(): ListboxItemContextValue {
  try {
    const context = getListboxItemContextInternal();
    if (context === undefined) {
      throw new Error();
    }
    return context;
  } catch {
    throw new Error(
      'Base UI: ListboxItemContext is missing. ListboxItem parts must be placed within <Listbox.Item>.',
    );
  }
}
