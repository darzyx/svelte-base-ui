import { getContext, setContext } from 'svelte';

export interface DialogPortalContextValue {
  readonly keepMounted: boolean;
}

const DIALOG_PORTAL_KEY = Symbol('DialogPortalContext');

export function setDialogPortalContext(value: DialogPortalContextValue): void {
  setContext(DIALOG_PORTAL_KEY, value);
}

export function useDialogPortalContext(): DialogPortalContextValue {
  const ctx = getContext<DialogPortalContextValue | undefined>(DIALOG_PORTAL_KEY);
  if (ctx === undefined) {
    throw new Error('Base UI: <Dialog.Portal> is missing.');
  }
  return ctx;
}
