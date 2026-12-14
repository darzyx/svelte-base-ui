import { describe, expect, it } from 'vitest';
import { clamp } from './clamp.js';
import { valueToPercent } from './valueToPercent.js';
import { areArraysEqual } from './areArraysEqual.js';
import { formatNumber } from './formatNumber.js';
import { mergeStyles, parseStyleToMap, serializeStyle } from './style.js';
import { getFilter } from '../internals/filter.js';
import { serializeValue, stringifyAsLabel, stringifyAsValue } from '../internals/serializeValue.js';
import { defaultItemEquality, findItemIndex } from '../internals/itemEquality.js';
import { RequestQueue } from '../internals/RequestQueue.js';

describe('shared utilities & internals', () => {
  it('clamp clamps numbers to [min, max]', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('valueToPercent computes bounded percentages', () => {
    expect(valueToPercent(50, 0, 100)).toBe(50);
    expect(valueToPercent(25, 0, 50)).toBe(50);
    expect(valueToPercent(0, 0, 0)).toBe(0);
  });

  it('areArraysEqual compares arrays with optional custom comparator', () => {
    expect(areArraysEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(areArraysEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(areArraysEqual([{ id: 1 }], [{ id: 1 }], (a, b) => a.id === b.id)).toBe(true);
  });

  it('formatNumber formats numbers with Intl options', () => {
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5');
    expect(formatNumber(0.5, 'en-US', { style: 'percent' })).toBe('50%');
    expect(formatNumber(null, 'en-US')).toBe('');
  });

  it('style helpers preserve quoted semicolons, CSS custom properties, and vendor prefixes', () => {
    const parsed = new Map<string, string>();
    parseStyleToMap('content: "a;b"; --anchor-width: 120px; color: red', parsed);
    expect(parsed.get('content')).toBe('"a;b"');
    expect(parsed.get('--anchor-width')).toBe('120px');
    expect(parsed.get('color')).toBe('red');

    const serialized = serializeStyle({
      msTransform: 'scale(1)',
      WebkitUserSelect: 'none',
      '--popup-width': '200px',
    });
    expect(serialized).toContain('-ms-transform: scale(1)');
    expect(serialized).toContain('-webkit-user-select: none');
    expect(serialized).toContain('--popup-width: 200px');

    const merged = mergeStyles('color: red; padding: 4px', { color: 'blue', margin: '8px' });
    expect(merged).toContain('color: blue');
    expect(merged).toContain('padding: 4px');
    expect(merged).toContain('margin: 8px');
  });

  it('getFilter performs locale-aware diacritic-insensitive matching', () => {
    const filter = getFilter({ locale: 'en-US' });
    expect(filter.contains('Café Latte', 'cafe')).toBe(true);
    expect(filter.startsWith('Über', 'ub')).toBe(true);
    expect(filter.endsWith('Svelte Base UI', 'ui')).toBe(true);
    expect(filter.contains('Apple', 'xyz')).toBe(false);
  });

  it('serializeValue / stringifyAsLabel / stringifyAsValue handle primitives and objects', () => {
    expect(serializeValue(null)).toBe('');
    expect(serializeValue('hello')).toBe('hello');
    expect(serializeValue({ a: 1 })).toBe('{"a":1}');
    expect(stringifyAsLabel({ label: 'Alpha', value: 'a' })).toBe('Alpha');
    expect(stringifyAsValue({ id: 7 }, (item) => String(item.id))).toBe('7');
  });

  it('itemEquality helpers compare primitives, plain objects, and arrays structurally', () => {
    expect(defaultItemEquality({ id: 1 }, { id: 1 })).toBe(true);
    expect(defaultItemEquality(NaN, NaN)).toBe(true);
    expect(findItemIndex([1, 2, 3], 2, defaultItemEquality)).toBe(1);
    expect(findItemIndex([{ id: 1 }, { id: 2 }], { id: 2 }, defaultItemEquality)).toBe(1);
  });

  it('RequestQueue tracks queued/pending status and respects maxConcurrentRequests', async () => {
    const fetched: string[] = [];
    const queue = new RequestQueue<string>({
      maxConcurrentRequests: 1,
      async fetchFn(key) {
        fetched.push(key);
        await queue.setRequestSettled(key);
      },
    });

    await queue.queue(['a', 'b']);
    expect(fetched).toEqual(['a', 'b']);
    expect(queue.getRequestStatus('a')).toBe('unknown');
  });
});
