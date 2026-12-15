import type { ItemEqualityComparer } from '../../internals/itemEquality.js';
import { stringifyAsLabel } from '../../internals/serializeValue.js';
import { error } from '../../utils/log.js';

export type ComboboxPrimitiveValue = string | number | bigint | boolean;

type RemoveIndexSignature<Type> = {
  [
    Key in keyof Type as string extends Key
      ? never
      : number extends Key
        ? never
        : symbol extends Key
          ? never
          : Key
  ]: Type[Key];
};

/** Whether any constituent of `Item` explicitly declares an `items` field that may be an array. */
type HasGroupShape<Item> = Item extends object
  ? 'items' extends keyof RemoveIndexSignature<Item>
    ? [Extract<NonNullable<Item['items']>, ReadonlyArray<unknown>>] extends [never]
      ? never[] extends NonNullable<Item['items']>
        ? true
        : never
      : true
    : never
  : never;

type IsAny<T> = 0 extends 1 & T ? true : false;

type GroupShapedItemsError =
  'Base UI: items passed to createItems() cannot have an `items` array property because it marks a group. Rename the field or cast the data.';

type RejectGroupShapedItems<Item> =
  IsAny<Item> extends true
    ? unknown
    : true extends HasGroupShape<Item>
      ? GroupShapedItemsError
      : unknown;

type ComboboxItemsData<Item> =
  | readonly { items: ReadonlyArray<Item> }[]
  | (Extract<Item, { items: ReadonlyArray<unknown> }> extends never ? readonly Item[] : never);

export interface ComboboxItemCollection<
  Item = any,
  Value extends ComboboxPrimitiveValue = ComboboxPrimitiveValue,
> {
  readonly __isComboboxItemCollection: true;
  readonly data: readonly Item[] | readonly { readonly items: readonly Item[] }[] | undefined;
  readonly value: (item: Item) => Value;
  readonly itemLabel: (item: Item) => string;
  hasValue(itemValue: Value, isEqual: ItemEqualityComparer<Value>): boolean;
  findItem(itemValue: Value, isEqual: ItemEqualityComparer<Value>): Item | undefined;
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

export function isComboboxItemCollection(
  value: unknown,
): value is ComboboxItemCollection<any, any> {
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

export function findCollectionItem<Item, Value>(
  map: Map<Value, Item>,
  itemValue: Value,
  isEqual: ItemEqualityComparer<Value>,
): Item | undefined {
  if (map.has(itemValue)) {
    return map.get(itemValue);
  }
  for (const [k, item] of map.entries()) {
    if (isEqual(k, itemValue)) {
      return item;
    }
  }
  return undefined;
}

/**
 * Creates a lazily indexed collection for `<Combobox.Root items={...}>`.
 * Matches upstream Base UI v1.9.0 `Combobox.createItems()`.
 */
export function createComboboxItems<Item, Value extends ComboboxPrimitiveValue>(
  data: (ComboboxItemsData<Item> & RejectGroupShapedItems<Item>) | undefined,
  options: CreateComboboxItemsOptions<Item, Value>,
): ComboboxItemCollection<Item, Value> {
  const { getValue, getLabel } = options;
  let valueToItem: Map<Value, Item> | null = null;

  function ensureDerived(): Map<Value, Item> {
    if (valueToItem === null) {
      const derived = new Map<Value, Item>();
      for (const item of flattenLeafItems(data as readonly Item[] | undefined)) {
        if (item == null) continue;
        const derivedValue = getValue(item);
        if (!derived.has(derivedValue)) {
          derived.set(derivedValue, item);
        } else {
          error(
            `Two items passed to createItems() derived the value ${String(derivedValue)}, so selection and label ` +
              'resolution cannot tell them apart: the first item wins the label and every item ' +
              'carrying the value renders as selected. Return a unique value from `getValue`.',
          );
        }
      }
      valueToItem = derived;
    }
    return valueToItem;
  }

  function value(item: Item): Value {
    if (item == null) return item as unknown as Value;
    return getValue(item);
  }

  return {
    __isComboboxItemCollection: true,
    data: data as readonly Item[] | readonly { readonly items: readonly Item[] }[] | undefined,
    value,
    itemLabel: getLabel,
    hasValue(itemValue, isEqual) {
      return findCollectionItem(ensureDerived(), itemValue, isEqual) !== undefined;
    },
    findItem(itemValue, isEqual) {
      return findCollectionItem(ensureDerived(), itemValue, isEqual);
    },
    label(itemValue, isEqual, fallback) {
      const item = findCollectionItem(ensureDerived(), itemValue, isEqual);
      if (item !== undefined) return getLabel(item);
      return stringifyAsLabel(itemValue, fallback);
    },
  };
}
