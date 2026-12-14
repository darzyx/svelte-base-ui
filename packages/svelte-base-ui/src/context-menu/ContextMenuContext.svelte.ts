import { getContext, setContext } from 'svelte';
import type { VirtualElement } from '@floating-ui/dom';

const CONTEXT_MENU_ROOT_KEY = Symbol('BaseUIContextMenuRootContext');

export interface ContextMenuRootContextValue {
  readonly anchor: VirtualElement | null;
  setAnchor(el: VirtualElement | null): void;
  readonly initialCursorPoint: { x: number; y: number } | null;
  setInitialCursorPoint(pt: { x: number; y: number } | null): void;
}

export function setContextMenuRootContext(value: ContextMenuRootContextValue): void {
  setContext(CONTEXT_MENU_ROOT_KEY, value);
}

export function useContextMenuRootContext(optional?: false): ContextMenuRootContextValue;
export function useContextMenuRootContext(optional: true): ContextMenuRootContextValue | null;
export function useContextMenuRootContext(optional = false): ContextMenuRootContextValue | null {
  const ctx = getContext<ContextMenuRootContextValue | undefined>(CONTEXT_MENU_ROOT_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error('Base UI: ContextMenu parts must be rendered inside <ContextMenu.Root>.');
  }
  return ctx;
}
