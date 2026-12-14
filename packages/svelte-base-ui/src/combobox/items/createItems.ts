import type { ItemEqualityComparer } from '../../internals/itemEquality.js';
import { stringifyAsLabel } from '../../internals/serializeValue.js';

export type ComboboxPrimitiveValue = string | number | bigint | boolean;

export interface ComboboxItemCollection<
  Item = any,
  Value extends ComboboxPrimitiveValue = ComboboxPrimitiveValue,
> {
  readonly __isComboboxItemCollection: true;
  readonly data: readonly Item[] | readonly { readonly items: readonly Item[] }[] | undefined;
  readonly value: (item: Item) => Value;
  readonly itemLabel: (item: Item) => string;
  hasValue(itemValue: Value, isEqual: ItemEqualityComparer<Value>): boolean;
  label(
    itemValue: Value,
    isEqual: ItemEqualityComparer<Value>,
    fallback?: ((itemValue: Value) => string) | undefined,
  ): string;
}

export interface CreateComboboxItemsOptions<
  Item,
  Value extends ComboboxPrimitiveValue = ComboboxPrimitiveValue,
> {
  getValue: (item: Item) => Value;
  getLabel: (item: Item) => string;
}

export function isComboboxItemCollection(value: unknown): value is ComboboxItemCollection<any, any> {
  return (
    typeof value === 'object' &&
    value !== null &&
    '__isComboboxItemCollection' in value &&
    (value as ComboboxItemCollection).__isComboboxItemCollection === true
  );
}

export function isGroupedItems<Item>(
  data: readonly Item[] | readonly { readonly items: readonly Item[] }[] | undefined,
): data is readonly { readonly items: readonly Item[] }[] {
  if (!Array.isArray(data) || data.length === 0) return false;
  const first = data[0];
  return (
    typeof first === 'object' &&
    first !== null &&
    'items' in first &&
    Array.isArray((first as any).items)
  );
}

export function flattenLeafItems<Item>(
  data: readonly Item[] | readonly { readonly items: readonly Item[] }[] | undefined,
): Item[] {
  if (!data) return [];
  if (!isGroupedItems(data)) return [...(data as readonly Item[])];
  const result: Item[] = [];
  for (const group of data) {
    if (group && Array.isArray(group.items)) {
      for (const item of group.items) {
        result.push(item);
      }
    }
  }
  return result;
}

/**
 * Creates a lazily indexed collection for `<Combobox.Root items={...}>`.
 * Matches upstream Base UI v1.9.0 `Combobox.createItems()`.
 */
export function createComboboxItems<Item, Value extends ComboboxPrimitiveValue>(
  data: readonly Item[] | readonly { readonly items: readonly Item[] }[] | undefined,
  options: CreateComboboxItemsOptions<Item, Value>,
): ComboboxItemCollection<Item, Value> {
  const { getValue, getLabel } = options;
  let valueToItem: Map<Value, Item> | null = null;

  function ensureDerived(): Map<Value, Item> {
    if (valueToItem === null) {
      const derived = new Map<Value, Item>();
      for (const item of flattenLeafItems(data)) {
        if (item == null) continue;
        const derivedValue = getValue(item);
        if (!derived.has(derivedValue)) {
          derived.set(derivedValue, item);
        }
      }
      valueToItem = derived;
    }
    return valueToItem;
  }

  function findItem(
    map: Map<Value, Item>,
    itemValue: Value,
    isEqual: ItemEqualityComparer<Value>,
  ): Item | undefined {
    if (map.has(itemValue)) return map.get(itemValue);
    for (const [k, item] of map.entries()) {
      if (isEqual(k, itemValue)) return item;
    }
    return undefined;
  }

  function value(item: Item): Value {
    if (item == null) return item as unknown as Value;
    return getValue(item);
  }

  return {
    __isComboboxItemCollection: true,
    data,
    value,
    itemLabel: getLabel,
    hasValue(itemValue, isEqual) {
      return findItem(ensureDerived(), itemValue, isEqual) !== undefined;
    },
    label(itemValue, isEqual, fallback) {
      const item = findItem(ensureDerived(), itemValue, isEqual);
      if (item !== undefined) return getLabel(item);
      return stringifyAsLabel(itemValue, fallback);
    },
  };
}
