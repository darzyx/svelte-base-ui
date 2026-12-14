import { getContext, setContext } from 'svelte';
import type { Orientation } from '../types/index.js';
import type { MenuStore } from '../menu/store/MenuStore.svelte.js';
import type { MenuRootChangeEventReason } from '../menu/types.js';

export interface MenubarTriggerEntry {
  id: string;
  getElement: () => HTMLElement | null;
  getStore: () => MenuStore<any>;
  isOpen: () => boolean;
  isDisabled: () => boolean;
  openFromMenubar: (reason: MenuRootChangeEventReason, event?: Event) => void;
  closeFromMenubar: (reason: MenuRootChangeEventReason, event?: Event) => void;
}

export interface MenubarRootMenuEntry {
  id: string;
  isOpen: () => boolean;
}

export interface MenubarContextValue {
  readonly modal: boolean;
  readonly disabled: boolean;
  readonly orientation: Orientation;
  readonly loopFocus: boolean;
  readonly hasSubmenuOpen: boolean;
  readonly activeTriggerId: string | null;
  readonly menubarElement: HTMLElement | null;
  registerTrigger(entry: MenubarTriggerEntry): () => void;
  registerRootMenu(entry: MenubarRootMenuEntry): () => void;
  notifyTriggerOpenChange(
    triggerId: string,
    open: boolean,
    reason: MenuRootChangeEventReason | null,
  ): void;
  setFocusedTriggerId(id: string): void;
  isRovingActive(id: string): boolean;
  focusAdjacentTrigger(
    currentTriggerId: string | null,
    delta: 1 | -1 | 'first' | 'last',
    openTarget: boolean,
    event?: Event,
  ): void;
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
    throw new Error(
      'Base UI: MenubarContext is missing. Menubar parts must be placed within <Menubar>.',
    );
  }
  return ctx;
}
