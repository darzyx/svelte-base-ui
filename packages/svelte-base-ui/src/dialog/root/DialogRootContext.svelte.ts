import { getContext, setContext } from 'svelte';
import type { DialogStore } from '../store/DialogStore.svelte.js';

const DIALOG_ROOT_KEY = Symbol('DialogRootContext');

export function setDialogRootContext<Payload = unknown>(store: DialogStore<Payload>): void {
  setContext(DIALOG_ROOT_KEY, store);
}

export function useDialogRootContext<Payload = unknown>(optional?: false): DialogStore<Payload>;
export function useDialogRootContext<Payload = unknown>(
  optional: true,
): DialogStore<Payload> | null;
export function useDialogRootContext<Payload = unknown>(
  optional = false,
): DialogStore<Payload> | null {
  const ctx = getContext<DialogStore<Payload> | undefined>(DIALOG_ROOT_KEY);
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: DialogRootContext is missing. Dialog parts must be placed within <Dialog.Root>.',
    );
  }
  return ctx ?? null;
}
