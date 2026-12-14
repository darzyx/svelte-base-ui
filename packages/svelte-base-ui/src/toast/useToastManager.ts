import { useToastProviderContext } from './ToastContext.svelte.js';
import type {
  ToastManagerAddOptions,
  ToastManagerPromiseOptions,
  ToastManagerUpdateOptions,
  ToastObject,
} from './types.js';

export interface UseToastManagerReturn<Data extends object = any> {
  readonly toasts: Array<ToastObject<Data>>;
  add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;
  close: (id?: string) => void;
  update: <T extends Data = Data>(
    id: string,
    updates:
      | ToastManagerUpdateOptions<T>
      | ((prevToast: ToastObject<T>) => ToastManagerUpdateOptions<T>),
  ) => void;
  promise: <Value, T extends Data = Data>(
    promiseValue: Promise<Value>,
    options: ToastManagerPromiseOptions<Value, T>,
  ) => Promise<Value>;
}

/**
 * Returns a reactive toast manager object bound to the nearest `<Toast.Provider>`.
 * Access `manager.toasts` without destructuring to preserve Svelte 5 reactivity.
 */
export function useToastManager<Data extends object = any>(): UseToastManagerReturn<Data> {
  const store = useToastProviderContext();
  return {
    get toasts() {
      return store.toasts as Array<ToastObject<Data>>;
    },
    add: store.add,
    close: store.close,
    update: store.update,
    promise: store.promise,
  };
}
