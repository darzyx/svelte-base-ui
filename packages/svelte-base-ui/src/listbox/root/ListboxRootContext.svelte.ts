import { createContext } from 'svelte';
import type { ListboxStore } from '../store.svelte.js';

const [getListboxRootContextInternal, setListboxRootContextInternal] =
  createContext<ListboxStore>();

export function setListboxRootContext(store: ListboxStore): void {
  setListboxRootContextInternal(store);
}

export function useListboxRootContext(): ListboxStore {
  try {
    const store = getListboxRootContextInternal();
    if (store === undefined) {
      throw new Error();
    }
    return store;
  } catch {
    throw new Error(
      'Base UI: ListboxRootContext is missing. Listbox parts must be placed within <Listbox.Root>.',
    );
  }
}
