import type { ClassValue } from 'svelte/elements';

/**
 * Style object allowing camelCase CSS properties, kebab-case properties,
 * and CSS custom properties (`--*`).
 */
export type StyleProperties = Partial<
  Record<Exclude<keyof CSSStyleDeclaration, 'length' | 'parentRule'>, string | number | null | undefined>
> & {
  [key: `--${string}`]: string | number | null | undefined;
  [key: string]: string | number | null | undefined;
};

export type StyleValue = string | StyleProperties | null | undefined;

export type ClassProp<State> = ClassValue | ((state: State) => ClassValue);
export type StyleProp<State> = StyleValue | ((state: State) => StyleValue);

/**
 * CSS properties that accept raw numeric values without a `px` suffix.
 */
const UNITLESS_PROPERTIES = new Set([
  'animationIterationCount',
  'aspectRatio',
  'borderImageOutset',
  'borderImageSlice',
  'borderImageWidth',
  'boxFlex',
  'boxFlexGroup',
  'boxOrdinalGroup',
  'columnCount',
  'columns',
  'fillOpacity',
  'flex',
  'flexGrow',
  'flexNegative',
  'flexOrder',
  'flexPositive',
  'flexShrink',
  'floodOpacity',
  'fontWeight',
  'gridArea',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnSpan',
  'gridColumnStart',
  'gridRow',
  'gridRowEnd',
  'gridRowSpan',
  'gridRowStart',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'scale',
  'stopOpacity',
  'strokeDashoffset',
  'strokeMiterlimit',
  'strokeOpacity',
  'strokeWidth',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
]);

/**
 * Resolves any Svelte 5 `ClassValue` (string, array, object map, nested) into a clean string.
 */
export function resolveClassValue(value: ClassValue): string {
  if (!value) {
    return '';
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  if (Array.isArray(value)) {
    let result = '';
    for (let i = 0; i < value.length; i += 1) {
      const part = resolveClassValue(value[i]);
      if (part) {
        result = result ? `${result} ${part}` : part;
      }
    }
    return result;
  }
  if (typeof value === 'object') {
    let result = '';
    for (const key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key) && value[key]) {
        result = result ? `${result} ${key}` : key;
      }
    }
    return result;
  }
  return '';
}

export function resolveClassProp<State>(
  classProp: ClassProp<State> | undefined,
  state: State,
): string | undefined {
  if (classProp == null) {
    return undefined;
  }
  const resolved = typeof classProp === 'function' ? classProp(state) : classProp;
  const str = resolveClassValue(resolved);
  return str || undefined;
}

function camelToKebab(prop: string): string {
  if (prop.startsWith('--')) {
    return prop;
  }
  return prop.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

function formatCssValue(prop: string, value: string | number): string {
  if (typeof value === 'number') {
    if (value === 0 || prop.startsWith('--') || UNITLESS_PROPERTIES.has(prop)) {
      return String(value);
    }
    return `${value}px`;
  }
  return value;
}

/**
 * Serializes a style string or `StyleProperties` object into a CSS declaration string.
 */
export function serializeStyle(style: StyleValue): string | undefined {
  if (style == null) {
    return undefined;
  }
  if (typeof style === 'string') {
    const trimmed = style.trim();
    return trimmed || undefined;
  }
  const parts: string[] = [];
  for (const key in style) {
    if (!Object.prototype.hasOwnProperty.call(style, key)) {
      continue;
    }
    const val = style[key];
    if (val == null || val === '') {
      continue;
    }
    parts.push(`${camelToKebab(key)}: ${formatCssValue(key, val)}`);
  }
  return parts.length > 0 ? parts.join('; ') : undefined;
}

export function resolveStyleProp<State>(
  styleProp: StyleProp<State> | undefined,
  state: State,
): string | undefined {
  if (styleProp == null) {
    return undefined;
  }
  const resolved = typeof styleProp === 'function' ? styleProp(state) : styleProp;
  return serializeStyle(resolved);
}

/**
 * Parses a CSS inline style string into a normalized map (last declaration wins).
 */
function parseStyleToMap(style: StyleValue, target: Map<string, string>): void {
  if (style == null) {
    return;
  }
  if (typeof style === 'string') {
    // Split on semicolons outside parentheses (e.g., data URIs)
    let start = 0;
    let depth = 0;
    for (let i = 0; i <= style.length; i += 1) {
      const ch = style[i];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if ((ch === ';' && depth === 0) || i === style.length) {
        const decl = style.slice(start, i).trim();
        start = i + 1;
        if (!decl) continue;
        const colon = decl.indexOf(':');
        if (colon === -1) continue;
        const prop = decl.slice(0, colon).trim();
        const val = decl.slice(colon + 1).trim();
        if (prop && val) {
          target.set(prop.startsWith('--') ? prop : prop.toLowerCase(), val);
        }
      }
    }
    return;
  }
  for (const key in style) {
    if (!Object.prototype.hasOwnProperty.call(style, key)) {
      continue;
    }
    const val = style[key];
    if (val == null || val === '') {
      continue;
    }
    const cssProp = camelToKebab(key);
    target.set(cssProp, formatCssValue(key, val));
  }
}

/**
 * Merges two style values (string or object), with `theirStyle` overwriting conflicting properties from `ourStyle`.
 */
export function mergeStyles(ourStyle: StyleValue, theirStyle: StyleValue): string | undefined {
  if (ourStyle == null && theirStyle == null) {
    return undefined;
  }
  if (ourStyle == null) {
    return serializeStyle(theirStyle);
  }
  if (theirStyle == null) {
    return serializeStyle(ourStyle);
  }
  const map = new Map<string, string>();
  parseStyleToMap(ourStyle, map);
  parseStyleToMap(theirStyle, map);
  if (map.size === 0) {
    return undefined;
  }
  const parts: string[] = [];
  for (const [prop, val] of map) {
    parts.push(`${prop}: ${val}`);
  }
  return parts.join('; ');
}

/**
 * Imperatively sets CSS properties/custom properties on an element via an attachment/effect
 * without clobbering or being clobbered by a reactive `style` attribute.
 */
export function applyImperativeStyles(
  element: HTMLElement,
  styles: Record<string, string | null | undefined>,
): () => void {
  const keys = Object.keys(styles);
  for (const key of keys) {
    const value = styles[key];
    if (value == null || value === '') {
      element.style.removeProperty(key);
    } else {
      element.style.setProperty(key, value);
    }
  }
  return () => {
    for (const key of keys) {
      element.style.removeProperty(key);
    }
  };
}
