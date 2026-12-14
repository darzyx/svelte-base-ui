import { getContext, setContext } from 'svelte';
import type { ToastStore } from './ToastStore.svelte.js';
import type { ToastObject } from './types.js';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { StyleProperties } from '../types/index.js';

const TOAST_PROVIDER_KEY = Symbol('ToastProviderContext');
const TOAST_ROOT_KEY = Symbol('ToastRootContext');
const TOAST_POSITIONER_KEY = Symbol('ToastPositionerContext');

export function setToastProviderContext(store: ToastStore): void {
  setContext(TOAST_PROVIDER_KEY, store);
}

export function useToastProviderContext(): ToastStore {
  const ctx = getContext<ToastStore | undefined>(TOAST_PROVIDER_KEY);
  if (!ctx) {
    throw new Error('Base UI: useToastManager must be used within <Toast.Provider>.');
  }
  return ctx;
}

export interface ToastRootContextValue {
  readonly toast: ToastObject<any>;
  readonly titleId: string | undefined;
  readonly descriptionId: string | undefined;
  readonly visibleIndex: number;
  readonly expanded: boolean;
  setTitleId: (id: string | undefined) => void;
  clearTitleId: (id: string | undefined) => void;
  setDescriptionId: (id: string | undefined) => void;
  clearDescriptionId: (id: string | undefined) => void;
  recalculateHeight: (flush?: boolean) => void;
}

export function setToastRootContext(value: ToastRootContextValue): void {
  setContext(TOAST_ROOT_KEY, value);
}

export function useToastRootContext(): ToastRootContextValue {
  const ctx = getContext<ToastRootContextValue | undefined>(TOAST_ROOT_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ToastRootContext is missing. Toast parts must be used within <Toast.Root>.',
    );
  }
  return ctx;
}

export interface ToastPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement: (el: Element | null) => void;
}

export function setToastPositionerContext(value: ToastPositionerContextValue): void {
  setContext(TOAST_POSITIONER_KEY, value);
}

export function useToastPositionerContext(): ToastPositionerContextValue {
  const ctx = getContext<ToastPositionerContextValue | undefined>(TOAST_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ToastPositionerContext is missing. ToastPositioner parts must be placed within <Toast.Positioner>.',
    );
  }
  return ctx;
}
