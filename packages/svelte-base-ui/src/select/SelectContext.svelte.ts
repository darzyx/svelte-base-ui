import { getContext, setContext } from 'svelte';
import type { Align, Side } from '../internals/createAnchorPositioning.svelte.js';
import type { StyleProperties } from '../types/index.js';
import type { SelectStore } from './store/SelectStore.svelte.js';

const SELECT_ROOT_KEY = Symbol('BaseUISelectRootContext');
const SELECT_POSITIONER_KEY = Symbol('BaseUISelectPositionerContext');
const SELECT_ITEM_KEY = Symbol('BaseUISelectItemContext');
const SELECT_GROUP_KEY = Symbol('BaseUISelectGroupContext');

export function setSelectRootContext(store: SelectStore): void {
  setContext(SELECT_ROOT_KEY, store);
}

export function useSelectRootContext(optional?: false): SelectStore;
export function useSelectRootContext(optional: true): SelectStore | null;
export function useSelectRootContext(optional = false): SelectStore | null {
  const ctx = getContext<SelectStore | undefined>(SELECT_ROOT_KEY) ?? null;
  if (!ctx && !optional) {
    throw new Error(
      'Base UI: SelectRootContext is missing. Select parts must be placed within <Select.Root>.',
    );
  }
  return ctx;
}

export interface SelectPositionerContextValue {
  readonly side: Side | 'none';
  readonly align: Align;
  readonly arrowStyles: StyleProperties;
  readonly arrowUncentered: boolean;
  readonly alignItemWithTriggerActive: boolean;
  readonly isPositioned: boolean;
  readonly scrollUpArrowRef: { current: HTMLDivElement | null };
  readonly scrollDownArrowRef: { current: HTMLDivElement | null };
  setControlledAlignItemWithTrigger(value: boolean): void;
  setArrowElement(el: Element | null): void;
}

export function setSelectPositionerContext(value: SelectPositionerContextValue): void {
  setContext(SELECT_POSITIONER_KEY, value);
}

export function useSelectPositionerContext(): SelectPositionerContextValue {
  const ctx = getContext<SelectPositionerContextValue | undefined>(SELECT_POSITIONER_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: SelectPositionerContext is missing. SelectPositioner parts must be placed within <Select.Positioner>.',
    );
  }
  return ctx;
}

export interface SelectItemContextValue {
  readonly selected: boolean;
  readonly highlighted: boolean;
  readonly disabled: boolean;
  setTextLabel(text: string): void;
  setTextElement(el: HTMLElement | null): void;
}

export function setSelectItemContext(value: SelectItemContextValue): void {
  setContext(SELECT_ITEM_KEY, value);
}

export function useSelectItemContext(): SelectItemContextValue {
  const ctx = getContext<SelectItemContextValue | undefined>(SELECT_ITEM_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: SelectItemContext is missing. SelectItem parts must be placed within <Select.Item>.',
    );
  }
  return ctx;
}

export interface SelectGroupContextValue {
  setLabelId(
    id: string | undefined | ((currentId: string | undefined) => string | undefined),
  ): void;
}

export function setSelectGroupContext(value: SelectGroupContextValue): void {
  setContext(SELECT_GROUP_KEY, value);
}

export function useSelectGroupContext(): SelectGroupContextValue {
  const ctx = getContext<SelectGroupContextValue | undefined>(SELECT_GROUP_KEY);
  if (!ctx) {
    throw new Error(
      'Base UI: SelectGroupContext is missing. SelectGroup parts must be placed within <Select.Group>.',
    );
  }
  return ctx;
}
