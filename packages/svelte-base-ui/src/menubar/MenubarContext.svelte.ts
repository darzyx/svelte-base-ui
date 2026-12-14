import { getContext, setContext } from 'svelte';
import type { Orientation } from '../types/index.js';

export interface MenubarMenuEntry {
  id: string;
  getTrigger: () => HTMLElement | null;
  setOpen: (open: boolean) => void;
  isOpen: () => boolean;
  isDisabled: () => boolean;
}

export interface MenubarContextValue {
  readonly modal: boolean;
  readonly disabled: boolean;
  readonly orientation: Orientation;
  readonly loopFocus: boolean;
  readonly hasSubmenuOpen: boolean;
  readonly activeMenuId: string | null;
  readonly menubarElement: HTMLElement | null;
  setActiveMenuId(id: string | null): void;
  setFocusedMenuId(id: string): void;
  isRovingActive(id: string): boolean;
  registerMenu(entry: MenubarMenuEntry): () => void;
  focusAdjacentMenu(currentId: string, delta: 1 | -1 | 'first' | 'last', openTarget: boolean): void;
}

const MENUBAR_KEY = Symbol('BaseUIMenubarContext');

export function setMenubarContext(value: MenubarContextValue): void {
  setContext(MENUBAR_KEY, value);
}

export function useMenubarContext(optional?: false): MenubarContextValue;
export function useMenubarContext(optional: true): MenubarContextValue | null;
export function useMenubarContext(optional = false): MenubarContextValue | null {
  const ctx = getContext<MenubarContextValue | undefined>(MENUBAR_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error('Base UI: MenubarContext is missing.');
  }
  return ctx;
}
