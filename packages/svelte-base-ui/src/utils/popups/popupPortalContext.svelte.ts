import { getContext, setContext } from 'svelte';

const POPUP_PORTAL_KEY = Symbol('BaseUIPopupPortalContext');

export interface PopupPortalContextValue {
  readonly keepMounted: boolean;
}

export function setPopupPortalContext(value: PopupPortalContextValue): void {
  setContext(POPUP_PORTAL_KEY, value);
}

export function usePopupPortalContext(): PopupPortalContextValue | null {
  return getContext<PopupPortalContextValue | undefined>(POPUP_PORTAL_KEY) ?? null;
}
