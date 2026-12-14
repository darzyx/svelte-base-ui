import type { ClassValue } from 'svelte/elements';
import type { Attachment } from 'svelte/attachments';
import type { BaseUIEvent, ElementPropsOf, ElementTagName } from '../types/index.js';
import { mergeStyles, resolveClassValue, serializeStyle, type StyleValue } from '../utils/style.js';

type PropsRecord = Record<PropertyKey, any>;
type PropsOf<T extends ElementTagName | PropsRecord> = T extends ElementTagName
  ? ElementPropsOf<T>
  : T;
type InputProps<T extends ElementTagName | PropsRecord> =
  | PropsOf<T>
  | ((otherProps: PropsOf<T>) => PropsOf<T>)
  | undefined;

const EMPTY_PROPS: PropsRecord = {};

/**
 * Merges multiple sets of Svelte element props. Follows Object.assign precedence where the
 * rightmost object overwrites conflicting fields, with special handling for:
 *
 * - **Event handlers (`on*`)**: merged and executed right-to-left (rightmost runs first).
 *   For DOM `Event` arguments, calling `event.preventBaseUIHandler()` prevents earlier
 *   (left-positioned) handlers from running.
 * - **`class`**: resolved from any Svelte `ClassValue` to a `string` and concatenated
 *   right-to-left (rightmost first).
 * - **`style`**: merged as CSS declarations with rightmost properties taking precedence.
 * - **Attachments (`Symbol` keys from `createAttachmentKey()`)**: preserved via
 *   `Reflect.ownKeys`. Distinct keys survive untouched; colliding symbol keys compose both
 *   attachments cleanly.
 */
export function mergeProps<T extends ElementTagName | PropsRecord = PropsRecord>(
  a: InputProps<T>,
  b: InputProps<T>,
  c: InputProps<T>,
  d: InputProps<T>,
  e: InputProps<T>,
): PropsOf<T>;
export function mergeProps<T extends ElementTagName | PropsRecord = PropsRecord>(
  a: InputProps<T>,
  b: InputProps<T>,
  c: InputProps<T>,
  d: InputProps<T>,
): PropsOf<T>;
export function mergeProps<T extends ElementTagName | PropsRecord = PropsRecord>(
  a: InputProps<T>,
  b: InputProps<T>,
  c: InputProps<T>,
): PropsOf<T>;
export function mergeProps<T extends ElementTagName | PropsRecord = PropsRecord>(
  a: InputProps<T>,
  b: InputProps<T>,
): PropsOf<T>;
export function mergeProps(a: any, b: any, c?: any, d?: any, e?: any): PropsRecord {
  if (!c && !d && !e && !a) {
    return createInitialMergedProps(b);
  }

  let merged = createInitialMergedProps(a);

  if (b) {
    merged = mergeInto(merged, b);
  }
  if (c) {
    merged = mergeInto(merged, c);
  }
  if (d) {
    merged = mergeInto(merged, d);
  }
  if (e) {
    merged = mergeInto(merged, e);
  }

  return merged;
}

/**
 * Merges an arbitrary number of prop sets using the same logic as {@link mergeProps}.
 */
export function mergePropsN<T extends ElementTagName | PropsRecord = PropsRecord>(
  props: Array<InputProps<T>>,
): PropsOf<T> {
  if (props.length === 0) {
    return EMPTY_PROPS as PropsOf<T>;
  }
  if (props.length === 1) {
    return createInitialMergedProps(props[0]) as PropsOf<T>;
  }

  let merged = createInitialMergedProps(props[0]);

  for (let i = 1; i < props.length; i += 1) {
    merged = mergeInto(merged, props[i]);
  }

  return merged as PropsOf<T>;
}

function createInitialMergedProps(inputProps: any): PropsRecord {
  if (typeof inputProps === 'function') {
    return cloneWithSymbols(inputProps(EMPTY_PROPS));
  }
  return copyInitialProps(inputProps);
}

function cloneWithSymbols(source: PropsRecord | undefined): PropsRecord {
  const result: PropsRecord = {};
  if (!source) {
    return result;
  }
  for (const key of Reflect.ownKeys(source)) {
    result[key] = source[key];
  }
  return result;
}

function mergeInto(merged: PropsRecord, inputProps: any): PropsRecord {
  if (typeof inputProps === 'function') {
    return inputProps(merged);
  }
  return mutablyMergeInto(merged, inputProps);
}

function copyInitialProps(inputProps: PropsRecord | undefined): PropsRecord {
  const copiedProps: PropsRecord = {};
  if (!inputProps) {
    return copiedProps;
  }

  for (const key of Reflect.ownKeys(inputProps)) {
    const value = inputProps[key];
    if (typeof key === 'symbol') {
      copiedProps[key] = value;
      continue;
    }
    if (key === 'class') {
      const resolved = resolveClassValue(value as ClassValue);
      if (resolved) {
        copiedProps.class = resolved;
      }
    } else if (key === 'style') {
      const serialized = serializeStyle(value as StyleValue);
      if (serialized !== undefined) {
        copiedProps.style = serialized;
      }
    } else if (isEventHandler(key, value)) {
      copiedProps[key] = wrapEventHandler(value as ((...args: any[]) => any) | undefined);
    } else {
      copiedProps[key] = value;
    }
  }

  return copiedProps;
}

function mutablyMergeInto(
  mergedProps: PropsRecord,
  externalProps: PropsRecord | undefined,
): PropsRecord {
  if (!externalProps) {
    return mergedProps;
  }

  for (const key of Reflect.ownKeys(externalProps)) {
    const externalValue = externalProps[key];

    if (typeof key === 'symbol') {
      const existing = mergedProps[key];
      if (typeof existing === 'function' && typeof externalValue === 'function') {
        mergedProps[key] = composeAttachments(existing as Attachment, externalValue as Attachment);
      } else if (externalValue !== undefined) {
        mergedProps[key] = externalValue;
      }
      continue;
    }

    switch (key) {
      case 'style': {
        const merged = mergeStyles(mergedProps.style as StyleValue, externalValue as StyleValue);
        if (merged !== undefined) {
          mergedProps.style = merged;
        }
        break;
      }
      case 'class': {
        const merged = mergeClassNames(
          mergedProps.class as ClassValue,
          externalValue as ClassValue,
        );
        if (merged !== undefined) {
          mergedProps.class = merged;
        }
        break;
      }
      default: {
        if (isEventHandler(key, externalValue)) {
          mergedProps[key] = mergeEventHandlers(
            mergedProps[key] as ((...args: any[]) => any) | undefined,
            externalValue as ((...args: any[]) => any) | undefined,
          );
        } else {
          mergedProps[key] = externalValue;
        }
      }
    }
  }

  return mergedProps;
}

const composedAttachmentCache = new WeakMap<Attachment, WeakMap<Attachment, Attachment>>();
const wrappedHandlerCache = new WeakMap<(...args: any[]) => any, (...args: any[]) => any>();
const mergedHandlerCache = new WeakMap<
  (...args: any[]) => any,
  WeakMap<(...args: any[]) => any, (...args: any[]) => any>
>();

function composeAttachments(first: Attachment, second: Attachment): Attachment {
  if (first === second) {
    return first;
  }
  let inner = composedAttachmentCache.get(first);
  if (!inner) {
    inner = new WeakMap();
    composedAttachmentCache.set(first, inner);
  }
  const cached = inner.get(second);
  if (cached) {
    return cached;
  }
  const composed: Attachment = (element) => {
    const cleanupA = first(element);
    const cleanupB = second(element);
    return () => {
      cleanupB?.();
      cleanupA?.();
    };
  };
  inner.set(second, composed);
  return composed;
}

function isEventHandler(key: string, value: unknown): boolean {
  if (key.length < 3) {
    return false;
  }
  const code0 = key.charCodeAt(0);
  const code1 = key.charCodeAt(1);
  const code2 = key.charCodeAt(2);
  const isAlphaAfterOn = (code2 >= 97 && code2 <= 122) || (code2 >= 65 && code2 <= 90);
  return (
    code0 === 111 /* o */ &&
    code1 === 110 /* n */ &&
    isAlphaAfterOn &&
    (typeof value === 'function' || typeof value === 'undefined')
  );
}

function isDOMEvent(event: unknown): event is Event {
  if (event == null || typeof event !== 'object') {
    return false;
  }
  if (typeof Event !== 'undefined' && event instanceof Event) {
    return true;
  }
  return (
    typeof (event as Event).preventDefault === 'function' &&
    typeof (event as Event).type === 'string'
  );
}

function mergeEventHandlers(
  ourHandler: ((...args: any[]) => any) | undefined,
  theirHandler: ((...args: any[]) => any) | undefined,
): ((...args: any[]) => any) | undefined {
  if (!theirHandler) {
    return ourHandler;
  }
  if (!ourHandler) {
    return wrapEventHandler(theirHandler);
  }

  let inner = mergedHandlerCache.get(ourHandler);
  if (!inner) {
    inner = new WeakMap();
    mergedHandlerCache.set(ourHandler, inner);
  }
  const cached = inner.get(theirHandler);
  if (cached) {
    return cached;
  }

  const merged = (...args: unknown[]) => {
    const event = args[0];

    if (isDOMEvent(event)) {
      const baseUIEvent = event as BaseUIEvent<typeof event>;
      makeEventPreventable(baseUIEvent);

      const result = theirHandler(...args);

      if (!baseUIEvent.baseUIHandlerPrevented) {
        ourHandler(...args);
      }

      return result;
    }

    const result = theirHandler(...args);
    ourHandler(...args);
    return result;
  };
  inner.set(theirHandler, merged);
  return merged;
}

function wrapEventHandler(
  handler: ((...args: any[]) => any) | undefined,
): ((...args: any[]) => any) | undefined {
  if (!handler) {
    return handler;
  }

  const cached = wrappedHandlerCache.get(handler);
  if (cached) {
    return cached;
  }

  const wrapped = (...args: unknown[]) => {
    const event = args[0];

    if (isDOMEvent(event)) {
      makeEventPreventable(event as BaseUIEvent<typeof event>);
    }

    return handler(...args);
  };
  wrappedHandlerCache.set(handler, wrapped);
  return wrapped;
}

export function makeEventPreventable<T extends Event>(event: BaseUIEvent<T>): BaseUIEvent<T> {
  if (typeof event.preventBaseUIHandler !== 'function') {
    let prevented = false;
    Object.defineProperty(event, 'preventBaseUIHandler', {
      configurable: true,
      writable: true,
      value() {
        prevented = true;
      },
    });
    Object.defineProperty(event, 'baseUIHandlerPrevented', {
      configurable: true,
      get() {
        return prevented;
      },
    });
    // Native DOM focus/blur events have `cancelable === false`, so `event.preventDefault()`
    // would otherwise be a silent no-op and leave `event.defaultPrevented === false`.
    if (!event.cancelable && typeof event.preventDefault === 'function') {
      const origPreventDefault = event.preventDefault.bind(event);
      let syntheticDefaultPrevented = false;
      Object.defineProperty(event, 'preventDefault', {
        configurable: true,
        writable: true,
        value() {
          syntheticDefaultPrevented = true;
          origPreventDefault();
        },
      });
      Object.defineProperty(event, 'defaultPrevented', {
        configurable: true,
        get() {
          return syntheticDefaultPrevented;
        },
      });
    }
  }
  return event;
}

export function mergeClassNames(
  ourClass: ClassValue | undefined,
  theirClass: ClassValue | undefined,
): string | undefined {
  const ours = ourClass != null ? resolveClassValue(ourClass) : '';
  const theirs = theirClass != null ? resolveClassValue(theirClass) : '';

  if (theirs) {
    return ours ? `${theirs} ${ours}` : theirs;
  }
  return ours || undefined;
}
