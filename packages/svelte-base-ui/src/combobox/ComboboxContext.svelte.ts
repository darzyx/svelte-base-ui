import { getContext, setContext } from 'svelte';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { StyleProperties } from '../types/index.js';
import type { ComboboxStore } from './store/ComboboxStore.svelte.js';

const COMBOBOX_ROOT_KEY = Symbol('BaseUIComboboxRootContext');
const COMBOBOX_PORTAL_KEY = Symbol('BaseUIComboboxPortalContext');
const COMBOBOX_POSITIONER_KEY = Symbol('BaseUIComboboxPositionerContext');
const COMBOBOX_ITEM_KEY = Symbol('BaseUIComboboxItemContext');
const COMBOBOX_GROUP_KEY = Symbol('BaseUIComboboxGroupContext');
const COMBOBOX_CHIPS_KEY = Symbol('BaseUIComboboxChipsContext');
const COMBOBOX_CHIP_KEY = Symbol('BaseUIComboboxChipContext');

export function setComboboxRootContext(store: ComboboxStore): void {
  setContext(COMBOBOX_ROOT_KEY, store);
}

export function useComboboxRootContext(optional?: false): ComboboxStore;
export function useComboboxRootContext(optional: true): ComboboxStore | null;
export function useComboboxRootContext(optional = false): ComboboxStore | null {
  const ctx = getContext<ComboboxStore | undefined>(COMBOBOX_ROOT_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: ComboboxRootContext is missing. Combobox parts must be placed within <Combobox.Root>.',
    );
  }
  return ctx;
}

export interface ComboboxPortalContextValue {
  readonly keepMounted: boolean;
}

export function setComboboxPortalContext(value: ComboboxPortalContextValue): void {
  setContext(COMBOBOX_PORTAL_KEY, value);
}

export function useComboboxPortalContext(optional?: false): ComboboxPortalContextValue;
export function useComboboxPortalContext(optional: true): ComboboxPortalContextValue | null;
export function useComboboxPortalContext(optional = false): ComboboxPortalContextValue | null {
  const ctx = getContext<ComboboxPortalContextValue | undefined>(COMBOBOX_PORTAL_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error('Base UI: <Combobox.Portal> is missing.');
  }
  return ctx;
}

export interface ComboboxPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly anchorHidden: boolean;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement(el: Element | null): void;
}

export function setComboboxPositionerContext(value: ComboboxPositionerContextValue): void {
  setContext(COMBOBOX_POSITIONER_KEY, value);
}

export function useComboboxPositionerContext(optional?: false): ComboboxPositionerContextValue;
export function useComboboxPositionerContext(optional: true): ComboboxPositionerContextValue | null;
export function useComboboxPositionerContext(
  optional = false,
): ComboboxPositionerContextValue | null {
  const ctx =
    getContext<ComboboxPositionerContextValue | undefined>(COMBOBOX_POSITIONER_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: <Combobox.Popup> and <Combobox.Arrow> must be used within the <Combobox.Positioner> component',
    );
  }
  return ctx;
}

export interface ComboboxItemContextValue {
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly disabled: boolean;
  readonly transitionStatus: TransitionStatus;
}

export function setComboboxItemContext(value: ComboboxItemContextValue): void {
  setContext(COMBOBOX_ITEM_KEY, value);
}

export function useComboboxItemContext(): ComboboxItemContextValue {
  const ctx = getContext<ComboboxItemContextValue | undefined>(COMBOBOX_ITEM_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ComboboxItemContext is missing. ComboboxItem parts must be placed within <Combobox.Item>.',
    );
  }
  return ctx;
}

export interface ComboboxGroupContextValue {
  readonly items: readonly any[] | undefined;
  setLabelId(id: string | undefined): void;
  clearLabelId(id: string): void;
}

export function setComboboxGroupContext(value: ComboboxGroupContextValue): void {
  setContext(COMBOBOX_GROUP_KEY, value);
}

export function useComboboxGroupContext(optional?: false): ComboboxGroupContextValue;
export function useComboboxGroupContext(optional: true): ComboboxGroupContextValue | null;
export function useComboboxGroupContext(optional = false): ComboboxGroupContextValue | null {
  const ctx = getContext<ComboboxGroupContextValue | undefined>(COMBOBOX_GROUP_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: ComboboxGroupContext is missing. ComboboxGroup parts must be placed within <Combobox.Group>.',
    );
  }
  return ctx;
}

export interface ComboboxChipsContextValue {
  registerChip(el: HTMLElement): () => void;
  getChipIndex(el: HTMLElement | null): number;
  getChips(): readonly HTMLElement[];
}

export function setComboboxChipsContext(value: ComboboxChipsContextValue): void {
  setContext(COMBOBOX_CHIPS_KEY, value);
}

export function useComboboxChipsContext(optional?: false): ComboboxChipsContextValue;
export function useComboboxChipsContext(optional: true): ComboboxChipsContextValue | null;
export function useComboboxChipsContext(optional = false): ComboboxChipsContextValue | null {
  const ctx = getContext<ComboboxChipsContextValue | undefined>(COMBOBOX_CHIPS_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error('Base UI: <Combobox.Chip> must be rendered inside <Combobox.Chips>.');
  }
  return ctx;
}

export interface ComboboxChipContextValue {
  readonly value: any;
  readonly index: number;
  remove(event?: Event): { isPropagationAllowed: boolean } | null;
}

export function setComboboxChipContext(value: ComboboxChipContextValue): void {
  setContext(COMBOBOX_CHIP_KEY, value);
}

export function useComboboxChipContext(): ComboboxChipContextValue {
  const ctx = getContext<ComboboxChipContextValue | undefined>(COMBOBOX_CHIP_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: ComboboxChipContext is missing. ComboboxChip parts must be placed within <Combobox.Chip>.',
    );
  }
  return ctx;
}

/**
 * Returns a reactive handle to the currently filtered items inside `<Combobox.Root>`
 * or `<Autocomplete.Root>`. Access `filtered.current` inside templates or `$derived`.
 */
export function useFilteredItems<T = any>(): { readonly current: readonly T[] } {
  const store = useComboboxRootContext();
  return {
    get current() {
      return store.filteredItems as readonly T[];
    },
  };
}
