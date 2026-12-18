import { serializeValue, stringifyAsLabel, stringifyAsValue } from './serializeValue.js';

export type ItemRecord = Record<string, unknown>;
type ItemArray = ReadonlyArray<LabeledItem> | ReadonlyArray<Group<any>>;
export type ItemsInput = ItemRecord | ItemArray | undefined;

export interface LabeledItem {
  value: any;
  label: unknown;
}

export interface Group<Item = any> {
  [key: string]: unknown;
  items: ReadonlyArray<Item>;
}

function isGroup(item: any): item is Group<any> {
  return typeof item === 'object' && item != null && Array.isArray(item.items);
}

export function isGroupedItems(
  items: ReadonlyArray<any | Group<any>> | undefined,
): items is ReadonlyArray<Group<any>> {
  return isGroup(items?.[0]);
}

export function flattenLeafItems<Item>(
  items: readonly Item[] | readonly Group<Item>[],
): readonly Item[] {
  return isGroupedItems(items)
    ? (items as readonly Group<Item>[]).flatMap((group) => group.items)
    : (items as readonly Item[]);
}

function someLabeledItem(items: ItemArray, predicate: (item: LabeledItem) => boolean): boolean {
  return isGroupedItems(items)
    ? items.some((group) => group.items.some(predicate))
    : items.some(predicate);
}

/**
 * Checks if the items array contains an item with a null value that has a non-null label.
 */
export function hasNullItemLabel(items: ItemsInput): boolean {
  if (!Array.isArray(items)) {
    return items != null && Object.hasOwn(items, 'null');
  }

  return someLabeledItem(items, (item) => item != null && item.value == null && item.label != null);
}

export { serializeValue, stringifyAsLabel, stringifyAsValue };

export function resolveSelectedLabel(
  value: any,
  items: ItemsInput,
  itemToStringLabel?: (item: any) => string,
): unknown {
  if (itemToStringLabel && value != null) {
    return itemToStringLabel(value);
  }

  // Custom object with explicit label takes precedence
  const isObjectValue = value != null && typeof value === 'object';
  if (isObjectValue && 'label' in value && value.label != null) {
    return value.label;
  }

  let label: unknown;
  if (Array.isArray(items)) {
    if (!isObjectValue || 'value' in value) {
      const itemValue = isObjectValue ? value.value : value;
      someLabeledItem(items, (item) => {
        if (item != null && item.value === itemValue) {
          label = item.label;
          return true;
        }
        return false;
      });
    }
  } else if (items) {
    const key = String(value);
    if (Object.hasOwn(items, key)) {
      label = (items as ItemRecord)[key];
    }
  }

  return label ?? stringifyAsLabel(value);
}
