export function serializeValue(value: unknown): string {
  if (value == null) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function stringifyAsValue(item: unknown, itemToString?: (item: any) => string): string {
  if (itemToString && item != null) {
    return itemToString(item) ?? '';
  }
  return serializeValue(item);
}

export function stringifyAsLabel(item: unknown, itemToString?: (item: any) => string): string {
  if (itemToString && item != null) {
    return itemToString(item) ?? '';
  }
  if (item == null) {
    return '';
  }
  if (typeof item === 'string') {
    return item;
  }
  if (typeof item === 'object' && 'label' in item && (item as { label?: unknown }).label != null) {
    return String((item as { label: unknown }).label);
  }
  if (typeof item === 'object' && 'value' in item && (item as { value?: unknown }).value != null) {
    return String((item as { value: unknown }).value);
  }
  return String(item);
}
