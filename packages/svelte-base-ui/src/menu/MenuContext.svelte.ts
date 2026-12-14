import { getContext, setContext } from 'svelte';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { StyleProperties } from '../types/index.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { MenuStore } from './store/MenuStore.svelte.js';

const MENU_ROOT_KEY = Symbol('BaseUIMenuRootContext');
const MENU_PARENT_KEY = Symbol('BaseUIMenuParentContext');
const MENU_SUBMENU_KEY = Symbol('BaseUIMenuSubmenuContext');

export function setMenuParentContext(store: MenuStore<any> | null): void {
  setContext(MENU_PARENT_KEY, store);
}

export function useMenuParentContext(): MenuStore<any> | null {
  return getContext<MenuStore<any> | null | undefined>(MENU_PARENT_KEY) ?? null;
}

export interface MenuSubmenuRootContextValue {
  readonly isSubmenuRoot: true;
  getReturnElement?: (() => HTMLElement | null) | undefined;
  onTriggerKeyDown?: ((event: KeyboardEvent) => void) | undefined;
  onPopupKeyDown?: ((event: KeyboardEvent) => void) | undefined;
}

export function setMenuSubmenuRootContext(value: MenuSubmenuRootContextValue | null): void {
  setContext(MENU_SUBMENU_KEY, value);
}

export function useMenuSubmenuRootContext(): MenuSubmenuRootContextValue | null {
  return getContext<MenuSubmenuRootContextValue | null | undefined>(MENU_SUBMENU_KEY) ?? null;
}
const MENU_POSITIONER_KEY = Symbol('BaseUIMenuPositionerContext');
const MENU_GROUP_KEY = Symbol('BaseUIMenuGroupContext');
const MENU_CHECKBOX_ITEM_KEY = Symbol('BaseUIMenuCheckboxItemContext');
const MENU_RADIO_GROUP_KEY = Symbol('BaseUIMenuRadioGroupContext');
const MENU_RADIO_ITEM_KEY = Symbol('BaseUIMenuRadioItemContext');
const MENU_FILTER_KEY = Symbol('BaseUIMenuFilterContext');

export function setMenuRootContext<Payload = unknown>(store: MenuStore<Payload> | null): void {
  setContext(MENU_ROOT_KEY, store);
}

export function useMenuRootContext<Payload = unknown>(optional?: false): MenuStore<Payload>;
export function useMenuRootContext<Payload = unknown>(optional: true): MenuStore<Payload> | null;
export function useMenuRootContext<Payload = unknown>(
  optional = false,
): MenuStore<Payload> | null {
  const ctx = getContext<MenuStore<Payload> | undefined>(MENU_ROOT_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: MenuRootContext is missing. Menu parts must be placed within <Menu.Root>.',
    );
  }
  return ctx;
}

export interface MenuPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement(el: Element | null): void;
}

export function setMenuPositionerContext(value: MenuPositionerContextValue): void {
  setContext(MENU_POSITIONER_KEY, value);
}

export function useMenuPositionerContext(): MenuPositionerContextValue {
  const ctx = getContext<MenuPositionerContextValue | undefined>(MENU_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: MenuPositionerContext is missing. MenuPositioner parts must be placed within <Menu.Positioner>.',
    );
  }
  return ctx;
}

export interface MenuGroupContextValue {
  setLabelId(id: string | undefined): void;
  clearLabelId?(id: string): void;
}

export function setMenuGroupContext(value: MenuGroupContextValue): void {
  setContext(MENU_GROUP_KEY, value);
}

export function useMenuGroupContext(): MenuGroupContextValue {
  const ctx = getContext<MenuGroupContextValue | undefined>(MENU_GROUP_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: MenuGroupContext is missing. Menu group parts must be used within <Menu.Group> or <Menu.RadioGroup>.',
    );
  }
  return ctx;
}

export interface MenuIndicatorContextValue {
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly highlighted: boolean;
  readonly transitionStatus: TransitionStatus;
}

export function setMenuCheckboxItemContext(value: MenuIndicatorContextValue): void {
  setContext(MENU_CHECKBOX_ITEM_KEY, value);
}

export function useMenuCheckboxItemContext(): MenuIndicatorContextValue {
  const ctx = getContext<MenuIndicatorContextValue | undefined>(MENU_CHECKBOX_ITEM_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: MenuCheckboxItemContext is missing. MenuCheckboxItem parts must be placed within <Menu.CheckboxItem>.',
    );
  }
  return ctx;
}

export interface MenuRadioGroupContextValue {
  readonly value: any;
  readonly disabled: boolean;
  selectValue(val: any, event: Event): void;
}

export function setMenuRadioGroupContext(value: MenuRadioGroupContextValue): void {
  setContext(MENU_RADIO_GROUP_KEY, value);
}

export function useMenuRadioGroupContext(): MenuRadioGroupContextValue {
  const ctx = getContext<MenuRadioGroupContextValue | undefined>(MENU_RADIO_GROUP_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: MenuRadioGroupContext is missing. MenuRadioGroup parts must be placed within <Menu.RadioGroup>.',
    );
  }
  return ctx;
}

export function setMenuRadioItemContext(value: MenuIndicatorContextValue): void {
  setContext(MENU_RADIO_ITEM_KEY, value);
}

export function useMenuRadioItemContext(): MenuIndicatorContextValue {
  const ctx = getContext<MenuIndicatorContextValue | undefined>(MENU_RADIO_ITEM_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: MenuRadioItemContext is missing. MenuRadioItem parts must be placed within <Menu.RadioItem>.',
    );
  }
  return ctx;
}

export interface MenuFilterContextValue {
  readonly query: string;
  readonly matchCount: number;
  setQuery(q: string): void;
  matchesLabel(label: string): boolean;
  registerMatch(id: string, matched: boolean): () => void;
}

export function setMenuFilterContext(value: MenuFilterContextValue): void {
  setContext(MENU_FILTER_KEY, value);
}

export function useMenuFilterContext(optional?: false): MenuFilterContextValue;
export function useMenuFilterContext(optional: true): MenuFilterContextValue | null;
export function useMenuFilterContext(optional = false): MenuFilterContextValue | null {
  const ctx = getContext<MenuFilterContextValue | undefined>(MENU_FILTER_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error('Base UI: Menu filter parts must be rendered inside <Menu.FilterProvider>.');
  }
  return ctx;
}
