import { describe, expect, it, vi } from 'vitest';
import { clamp } from './clamp.js';
import { valueToPercent } from './valueToPercent.js';
import { areArraysEqual } from './areArraysEqual.js';
import { formatNumber } from './formatNumber.js';
import { parseNumber } from '../number-field/parse.js';
import {
  mergeStyles,
  parseStyleToMap,
  resolveClassValue,
  serializeStyle,
} from './style.js';
import { mergeCleanups } from './mergeCleanups.js';
import { mergeObjects } from './mergeObjects.js';
import { isElementDisabled } from './isElementDisabled.js';
import { stringifyLocale } from './stringifyLocale.js';
import { getDefaultFormSubmitter } from './getDefaultFormSubmitter.js';
import { activeElement, closest, contains, getTarget } from './shadowDom.js';
import { Timeout } from './timeout.svelte.js';
import { getFilter } from '../internals/filter.js';
import { serializeValue, stringifyAsLabel, stringifyAsValue } from '../internals/serializeValue.js';
import { defaultItemEquality, findItemIndex } from '../internals/itemEquality.js';
import { RequestQueue } from '../internals/RequestQueue.js';

describe('shared utilities', () => {
  describe('clamp', () => {
    it('clamps values within [min, max] including negative and float bounds', () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-2, 0, 10)).toBe(0);
      expect(clamp(15, 0, 10)).toBe(10);
      expect(clamp(-5, -10, -2)).toBe(-5);
      expect(clamp(-15, -10, -2)).toBe(-10);
      expect(clamp(0.5, 0, 1)).toBe(0.5);
      expect(clamp(5, 5, 5)).toBe(5);
    });

    it('handles Infinity and -Infinity cleanly', () => {
      expect(clamp(Infinity, 0, 100)).toBe(100);
      expect(clamp(-Infinity, 0, 100)).toBe(0);
      expect(clamp(50, -Infinity, Infinity)).toBe(50);
    });
  });

  describe('valueToPercent', () => {
    it('computes bounded percentages and guards zero-range divide-by-zero', () => {
      expect(valueToPercent(50, 0, 100)).toBe(50);
      expect(valueToPercent(25, 0, 50)).toBe(50);
      expect(valueToPercent(-10, -20, 20)).toBe(25);
      expect(valueToPercent(0, 0, 0)).toBe(0);
      expect(valueToPercent(10, 10, 10)).toBe(0);
    });
  });

  describe('areArraysEqual', () => {
    it('compares arrays by length, order, and optional comparator', () => {
      expect(areArraysEqual([], [])).toBe(true);
      expect(areArraysEqual([1, 2, 3], [1, 2, 3])).toBe(true);
      expect(areArraysEqual([1, 2, 3], [1, 3, 2])).toBe(false);
      expect(areArraysEqual([1, 2], [1, 2, 3])).toBe(false);
      expect(areArraysEqual([{ id: 1 }], [{ id: 1 }], (a, b) => a.id === b.id)).toBe(true);
      expect(areArraysEqual([{ id: 1 }], [{ id: 2 }], (a, b) => a.id === b.id)).toBe(false);
    });
  });

  describe('formatNumber & parseNumber', () => {
    it('formats numbers across locales and Intl.NumberFormat options', () => {
      expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5');
      expect(formatNumber(0.5, 'en-US', { style: 'percent' })).toBe('50%');
      expect(formatNumber(1234.56, 'de-DE')).toBe('1.234,56');
      expect(formatNumber(42, 'en-US', { style: 'currency', currency: 'USD' })).toBe('$42.00');
      expect(formatNumber(null, 'en-US')).toBe('');
      expect(formatNumber(null, 'de-DE')).toBe('');
    });

    it('parses ASCII, European, Arabic-Indic, Persian, fullwidth, Han, percent, permille, and currency numerals', () => {
      expect(parseNumber('1,234.56', 'en-US')).toBe(1234.56);
      expect(parseNumber('-42.5', 'en-US')).toBe(-42.5);
      expect(parseNumber('1.234,56', 'de-DE')).toBe(1234.56);
      expect(parseNumber('١٢٣٤', 'ar-EG')).toBe(1234);
      expect(parseNumber('۱۲۳۴', 'fa-IR')).toBe(1234);
      expect(parseNumber('１２３４', 'ja-JP')).toBe(1234);
      expect(parseNumber('一二三', 'zh-CN')).toBe(123);
      expect(parseNumber('50%', 'en-US', { style: 'percent' })).toBe(0.5);
      expect(parseNumber('25‰', 'en-US')).toBe(0.025);
      expect(parseNumber('$1,250.50', 'en-US', { style: 'currency', currency: 'USD' })).toBe(
        1250.5,
      );
      expect(parseNumber('not-a-number', 'en-US')).toBeNull();
      expect(parseNumber('', 'en-US')).toBeNull();
    });
  });

  describe('style & class helpers', () => {
    it('preserves quoted semicolons, data URIs, CSS custom properties, and vendor prefixes', () => {
      const parsed = new Map<string, string>();
      parseStyleToMap(
        'content: "a;b"; background-image: url("data:image/svg+xml;utf8,<svg/>"); --anchor-width: 120px; color: red',
        parsed,
      );
      expect(parsed.get('content')).toBe('"a;b"');
      expect(parsed.get('background-image')).toBe('url("data:image/svg+xml;utf8,<svg/>")');
      expect(parsed.get('--anchor-width')).toBe('120px');
      expect(parsed.get('color')).toBe('red');

      const serialized = serializeStyle({
        msTransform: 'scale(1)',
        WebkitUserSelect: 'none',
        '--popup-width': '200px',
        zIndex: 10,
      });
      expect(serialized).toContain('-ms-transform: scale(1)');
      expect(serialized).toContain('-webkit-user-select: none');
      expect(serialized).toContain('--popup-width: 200px');
      expect(serialized).toContain('z-index: 10');

      const merged = mergeStyles('color: red; padding: 4px', { color: 'blue', margin: '8px' });
      expect(merged).toContain('color: blue');
      expect(merged).toContain('padding: 4px');
      expect(merged).toContain('margin: 8px');
    });

    it('resolves Svelte ClassValue strings, arrays, nested arrays, and conditional objects', () => {
      expect(resolveClassValue('a b')).toBe('a b');
      const skipB = false;
      expect(resolveClassValue(['a', skipB && 'b', ['c', { d: true, e: false }]])).toBe('a c d');
      expect(resolveClassValue(null as any)).toBe('');
      expect(resolveClassValue(undefined as any)).toBe('');
    });
  });

  describe('mergeCleanups', () => {
    it('runs valid cleanup functions in reverse LIFO order and ignores falsy entries', () => {
      const order: string[] = [];
      const cleanup = mergeCleanups(
        () => order.push('first'),
        undefined,
        false,
        null,
        () => order.push('second'),
        () => order.push('third'),
      );
      cleanup();
      expect(order).toEqual(['third', 'second', 'first']);
    });
  });

  describe('mergeObjects & stringifyLocale & isElementDisabled', () => {
    it('merges objects with right-hand precedence and returns undefined when all inputs are undefined', () => {
      expect(mergeObjects(undefined, undefined)).toBeUndefined();
      expect(mergeObjects({ a: 1, b: 2 }, undefined)).toEqual({ a: 1, b: 2 });
      expect(mergeObjects({ a: 1, b: 2 }, { b: 20, c: 3 })).toEqual({
        a: 1,
        b: 20,
        c: 3,
      });
    });

    it('stringifies single locales, arrays, and undefined safely', () => {
      expect(stringifyLocale(undefined)).toBe('');
      expect(stringifyLocale('en-US')).toBe('en-US');
      expect(stringifyLocale(['de-DE', 'en-US'])).toContain('de-DE');
    });

    it('detects native disabled, fieldset disabled, and aria-disabled', () => {
      const btn = document.createElement('button');
      expect(isElementDisabled(btn)).toBe(false);
      btn.disabled = true;
      expect(isElementDisabled(btn)).toBe(true);

      const div = document.createElement('div');
      div.setAttribute('aria-disabled', 'true');
      expect(isElementDisabled(div)).toBe(true);
      expect(isElementDisabled(null)).toBe(true);
    });
  });

  describe('getDefaultFormSubmitter', () => {
    it('finds the first submit button/input in a form and ignores non-submit buttons', () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <button type="button" id="b1">Cancel</button>
        <input type="text" name="x" />
        <button type="submit" id="b2">Save</button>
        <input type="submit" id="b3" value="Other" />
      `;
      expect(getDefaultFormSubmitter(form)?.id).toBe('b2');
      expect(getDefaultFormSubmitter(null)).toBeNull();

      const noSubmitForm = document.createElement('form');
      noSubmitForm.innerHTML = '<button type="button">Only button</button>';
      expect(getDefaultFormSubmitter(noSubmitForm)).toBeNull();
    });
  });

  describe('shadowDom utilities', () => {
    it('traverses open ShadowRoot for activeElement, contains, closest, and getTarget', () => {
      const host = document.createElement('div');
      host.className = 'outer-host';
      document.body.appendChild(host);
      try {
        const shadow = host.attachShadow({ mode: 'open' });
        const inner = document.createElement('div');
        const btn = document.createElement('button');
        inner.appendChild(btn);
        shadow.appendChild(inner);

        expect(contains(host, btn)).toBe(true);
        expect(contains(inner, btn)).toBe(true);
        expect(contains(btn, host)).toBe(false);
        expect(closest(btn, '.outer-host')).toBe(host);

        btn.focus();
        expect(activeElement(document)).toBe(btn);

        let capturedTarget: EventTarget | null = null;
        host.addEventListener('click', (e) => {
          capturedTarget = getTarget(e);
        });
        btn.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
        expect(capturedTarget).toBe(btn);
      } finally {
        host.remove();
      }
    });
  });

  describe('Timeout', () => {
    it('starts, restarts, checks isStarted, and clears cleanly', () => {
      vi.useFakeTimers();
      try {
        const t = Timeout.create();
        const fn = vi.fn();
        expect(t.isStarted()).toBe(false);

        t.start(100, fn);
        expect(t.isStarted()).toBe(true);

        vi.advanceTimersByTime(50);
        // Restarting resets the 100ms timer
        t.start(100, fn);
        vi.advanceTimersByTime(60);
        expect(fn).not.toHaveBeenCalled();

        vi.advanceTimersByTime(40);
        expect(fn).toHaveBeenCalledTimes(1);
        expect(t.isStarted()).toBe(false);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('re-exported internal helpers sanity', () => {
    it('getFilter, serializeValue, itemEquality, and RequestQueue work end-to-end', async () => {
      const filter = getFilter({ locale: 'en-US' });
      expect(filter.contains('Café Latte', 'cafe')).toBe(true);
      expect(filter.startsWith('Über', 'ub')).toBe(true);
      expect(filter.endsWith('Svelte Base UI', 'ui')).toBe(true);

      expect(serializeValue(null)).toBe('');
      expect(serializeValue({ value: 'apple', label: 'Apple' })).toBe('apple');
      expect(serializeValue({ a: 1 })).toBe('{"a":1}');
      expect(stringifyAsLabel({ label: 'Alpha', value: 'a' })).toBe('Alpha');
      expect(stringifyAsValue({ id: 7 }, (item) => String(item.id))).toBe('7');

      expect(defaultItemEquality({ id: 1 }, { id: 1 })).toBe(true);
      expect(defaultItemEquality(NaN, NaN)).toBe(true);
      expect(findItemIndex([1, 2, 3], 2, defaultItemEquality)).toBe(1);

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
});
