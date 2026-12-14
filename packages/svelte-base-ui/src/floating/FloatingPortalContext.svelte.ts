import { getContext, setContext } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';

export type FocusManagerState = null | {
  modal: boolean;
  open: boolean;
  onOpenChange: (open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void;
  domReference: Element | null;
  closeOnFocusOut: boolean;
};

export interface FloatingPortalContextValue {
  readonly portalNode: HTMLElement | null;
  setFocusManagerState: (state: FocusManagerState) => void;
  readonly beforeInsideRef: { current: HTMLSpanElement | null };
  readonly afterInsideRef: { current: HTMLSpanElement | null };
  readonly beforeOutsideRef: { current: HTMLSpanElement | null };
  readonly afterOutsideRef: { current: HTMLSpanElement | null };
}

const PORTAL_CONTEXT_KEY = Symbol('FloatingPortalContext');

export function setFloatingPortalContext(value: FloatingPortalContextValue): void {
  setContext(PORTAL_CONTEXT_KEY, value);
}

export function useFloatingPortalContext(): FloatingPortalContextValue | null {
  return getContext<FloatingPortalContextValue | undefined>(PORTAL_CONTEXT_KEY) ?? null;
}
