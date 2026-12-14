import { getContext, setContext } from 'svelte';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { TransitionStatus } from '../internals/createTransitionStatus.svelte.js';
import type { StyleProperties } from '../types/index.js';
import type { ComboboxStore } from './store/ComboboxStore.svelte.js';

const COMBOBOX_ROOT_KEY = Symbol('BaseUIComboboxRootContext');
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
    throw new Error('Base UI: Combobox/Autocomplete parts must be rendered inside <Root>.');
  }
  return ctx;
}

export interface ComboboxPositionerContextValue {
  readonly side: Side;
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  setArrowElement(el: Element | null): void;
}

export function setComboboxPositionerContext(value: ComboboxPositionerContextValue): void {
  setContext(COMBOBOX_POSITIONER_KEY, value);
}

export function useComboboxPositionerContext(): ComboboxPositionerContextValue {
  const ctx = getContext<ComboboxPositionerContextValue | undefined>(COMBOBOX_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: <Combobox.Popup> / <Combobox.Arrow> must be rendered inside <Combobox.Positioner>.',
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
    throw new Error('Base UI: <Combobox.ItemIndicator> must be rendered inside <Combobox.Item>.');
  }
  return ctx;
}

export interface ComboboxGroupContextValue {
  readonly items: readonly any[] | undefined;
  setLabelId(id: string | undefined): void;
}

export function setComboboxGroupContext(value: ComboboxGroupContextValue): void {
  setContext(COMBOBOX_GROUP_KEY, value);
}

export function useComboboxGroupContext(optional?: false): ComboboxGroupContextValue;
export function useComboboxGroupContext(optional: true): ComboboxGroupContextValue | null;
export function useComboboxGroupContext(optional = false): ComboboxGroupContextValue | null {
  const ctx = getContext<ComboboxGroupContextValue | undefined>(COMBOBOX_GROUP_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error('Base UI: <Combobox.GroupLabel> must be rendered inside <Combobox.Group>.');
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
  remove(event?: Event): void;
}

export function setComboboxChipContext(value: ComboboxChipContextValue): void {
  setContext(COMBOBOX_CHIP_KEY, value);
}

export function useComboboxChipContext(): ComboboxChipContextValue {
  const ctx = getContext<ComboboxChipContextValue | undefined>(COMBOBOX_CHIP_KEY);
  if (!ctx) {
    throw new Error('Base UI: <Combobox.ChipRemove> must be rendered inside <Combobox.Chip>.');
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
