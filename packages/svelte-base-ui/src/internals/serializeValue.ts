function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Serializes a value for form submission, matching upstream `resolveValueLabel.ts`.
 * Unwraps `{ value, label }` objects to their `.value` before falling back to `String()` / `JSON.stringify()`.
 */
export function serializeValue(value: unknown): string {
  if (value == null) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (isRecord(value) && 'value' in value && value.value !== undefined) {
    return serializeValue(value.value);
  }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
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
  if (isRecord(item) && 'label' in item && item.label != null) {
    return String(item.label);
  }
  if (isRecord(item) && 'value' in item && item.value != null) {
    return String(item.value);
  }
  return String(item);
}
