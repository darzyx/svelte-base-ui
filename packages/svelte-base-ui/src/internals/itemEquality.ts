import { areArraysEqual } from '../utils/areArraysEqual.js';

export type ItemEqualityComparer<Item = any, Value = Item> = (
  itemValue: Item,
  selectedValue: Value,
) => boolean;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Compares plain objects/arrays structurally so Svelte 5 `$state` proxies wrapping an item
 * compare equal to the underlying raw item object (or another proxy of the same value).
 */
function deepEqualPlain(
  a: unknown,
  b: unknown,
  seen = new WeakMap<object, WeakSet<object>>(),
): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }

  const aIsArray = Array.isArray(a);
  const bIsArray = Array.isArray(b);
  if (aIsArray !== bIsArray) {
    return false;
  }

  // Cycle protection
  let seenForA = seen.get(a);
  if (seenForA?.has(b)) {
    return true;
  }
  if (!seenForA) {
    seenForA = new WeakSet();
    seen.set(a, seenForA);
  }
  seenForA.add(b);

  if (aIsArray && bIsArray) {
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqualPlain(a[i], b[i], seen)) {
        return false;
      }
    }
    return true;
  }

  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (let i = 0; i < keysA.length; i += 1) {
    const key = keysA[i]!;
    if (!Object.prototype.hasOwnProperty.call(b, key)) {
      return false;
    }
    if (!deepEqualPlain(a[key], b[key], seen)) {
      return false;
    }
  }
  return true;
}

/**
 * Default item equality comparer. Uses `Object.is` first, and falls back to plain-object/array
 * structural equality so Svelte 5 `$state` proxies match raw item objects cleanly.
 */
export const defaultItemEquality: ItemEqualityComparer = (itemValue, selectedValue) => {
  if (Object.is(itemValue, selectedValue)) {
    return true;
  }
  if (
    itemValue != null &&
    selectedValue != null &&
    typeof itemValue === 'object' &&
    typeof selectedValue === 'object'
  ) {
    return deepEqualPlain(itemValue, selectedValue);
  }
  return false;
};

export function compareItemEquality<Item, Value>(
  itemValue: Item | null | undefined,
  selectedValue: Value | null | undefined,
  comparer: ItemEqualityComparer<Item, Value>,
): boolean {
  if (itemValue == null || selectedValue == null) {
    return Object.is(itemValue, selectedValue);
  }
  return comparer(itemValue, selectedValue);
}

export function isSelectedValueDirty(
  currentValue: unknown,
  initialValue: unknown,
  comparer: ItemEqualityComparer,
): boolean {
  if (Array.isArray(currentValue) && Array.isArray(initialValue)) {
    return !areArraysEqual(currentValue, initialValue, (itemValue, initialItemValue) =>
      compareItemEquality(itemValue, initialItemValue, comparer),
    );
  }

  return !compareItemEquality(currentValue, initialValue, comparer);
}

export function selectedValueIncludes<Item, Value>(
  selectedValues: readonly Item[] | undefined | null,
  itemValue: Value,
  comparer: ItemEqualityComparer<Value, Item>,
): boolean {
  if (!selectedValues) {
    return false;
  }
  return selectedValues.some((selectedValue) => {
    if (selectedValue === undefined) {
      return false;
    }
    return compareItemEquality(itemValue, selectedValue, comparer);
  });
}

export function findItemIndex<Item, Value>(
  itemValues: readonly Item[] | undefined | null,
  selectedValue: Value,
  comparer: ItemEqualityComparer<Item, Value>,
): number {
  if (!itemValues) {
    return -1;
  }
  return itemValues.findIndex((itemValue) => {
    if (itemValue === undefined) {
      return false;
    }
    return compareItemEquality(itemValue, selectedValue, comparer);
  });
}

function createSelectionMatcher<Item, Value>(
  selectedValues: readonly Value[],
  comparer: ItemEqualityComparer<Item, Value>,
): (itemValue: Item) => boolean {
  // Only use Set O(1) indexing when using defaultItemEquality AND all selected values are primitives
  // (object items may be Svelte $state proxies that wouldn't hash identically in a Set).
  if (
    comparer !== defaultItemEquality ||
    selectedValues.some((v) => v !== null && typeof v === 'object')
  ) {
    return (itemValue) => selectedValueIncludes(selectedValues, itemValue, comparer);
  }
  const index = new Set<unknown>(selectedValues);
  index.delete(undefined);
  return (itemValue) =>
    index.has(itemValue) &&
    (itemValue !== 0 || selectedValues.some((v) => Object.is(itemValue, v)));
}

export function findSelectionIndex<Item, Value>(
  itemValues: readonly Item[],
  selectedValue: Value | readonly Value[] | null | undefined,
  comparer: ItemEqualityComparer<Item, Value>,
  multiple: boolean,
): number | null {
  const index =
    multiple && Array.isArray(selectedValue)
      ? itemValues.findIndex(createSelectionMatcher(selectedValue, comparer))
      : findItemIndex(itemValues, selectedValue as Value, comparer);
  return index === -1 ? null : index;
}

export function resolveSelectedIndex<Item, Value>(
  index: number,
  itemValue: Item,
  registry: readonly Item[],
  selectedValues: readonly Value[],
  comparer: ItemEqualityComparer<Item, Value>,
  currentIndex: number | null,
): number | null {
  if (selectedValueIncludes(selectedValues, itemValue, comparer)) {
    return currentIndex != null &&
      index > currentIndex &&
      selectedValueIncludes(selectedValues, registry[currentIndex], comparer)
      ? currentIndex
      : index;
  }
  return index === currentIndex
    ? findSelectionIndex(registry, selectedValues, comparer, true)
    : currentIndex;
}

export function removeItem<Item, Value>(
  selectedValues: readonly Item[],
  itemValue: Value,
  comparer: ItemEqualityComparer<Value, Item>,
): Item[] {
  return selectedValues.filter(
    (selectedValue) => !compareItemEquality(itemValue, selectedValue, comparer),
  );
}
