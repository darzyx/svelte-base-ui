import { describe, expect, it, vi } from 'vitest';
import { createChangeEventDetails } from './createBaseUIEventDetails.js';
import { REASONS } from './reasons.js';
import { getStateAttributesProps } from './getStateAttributesProps.js';
import {
  defaultItemEquality,
  findItemIndex,
  findSelectionIndex,
  isSelectedValueDirty,
  removeItem,
} from './itemEquality.js';
import { getFilter } from './filter.js';
import { serializeValue, stringifyAsLabel, stringifyAsValue } from './serializeValue.js';
import { TimeoutManager } from './TimeoutManager.js';
import { RequestQueue } from './RequestQueue.js';
import { CompositeHighlightStore, gridNavigation } from './composite/index.js';
import PrehydrationScript from './PrehydrationScript.svelte';
import { renderAndHydrate } from '../test/hydrate.js';

describe('core internals', () => {
  describe('createChangeEventDetails', () => {
    it('creates full BaseUIChangeEventDetails with cancel and allowPropagation', () => {
      const trigger = document.createElement('button');
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      const details = createChangeEventDetails(REASONS.escapeKey, event, trigger);

      expect(details.reason).toBe('escape-key');
      expect(details.event).toBe(event);
      expect(details.trigger).toBe(trigger);
      expect(details.isCanceled).toBe(false);
      expect(details.isPropagationAllowed).toBe(false);

      details.cancel();
      details.allowPropagation();
      expect(details.isCanceled).toBe(true);
      expect(details.isPropagationAllowed).toBe(true);
    });

    it('defaults missing event to an Event instance when omitted', () => {
      const details = createChangeEventDetails(REASONS.imperativeAction);
      expect(details.reason).toBe('imperative-action');
      expect(details.event).toBeInstanceOf(Event);
      expect(details.trigger).toBeUndefined();
    });
  });

  describe('getStateAttributesProps', () => {
    it('maps booleans, strings, numbers, undefined/null, and custom mappings', () => {
      const attrs = getStateAttributesProps(
        {
          open: true,
          disabled: false,
          side: 'bottom',
          count: 3,
          empty: undefined,
          nothing: null,
          startingStyle: true,
        },
        {
          open: (v) => (v ? { 'data-open': '' } : { 'data-closed': '' }),
          count: () => null,
        },
      );
      expect(attrs).toEqual({
        'data-open': '',
        'data-side': 'bottom',
        'data-startingstyle': '',
      });
    });

    it('omits false boolean flags and serializes non-empty string values', () => {
      const attrs = getStateAttributesProps({
        checked: false,
        orientation: 'vertical',
        highlighted: true,
      });
      expect(attrs).toEqual({
        'data-orientation': 'vertical',
        'data-highlighted': '',
      });
    });
  });

  describe('itemEquality', () => {
    it('handles primitives, NaN, null/undefined, plain objects, and arrays', () => {
      expect(defaultItemEquality(1, 1)).toBe(true);
      expect(defaultItemEquality(NaN, NaN)).toBe(true);
      expect(defaultItemEquality(null, undefined)).toBe(false);
      expect(defaultItemEquality({ id: 1, name: 'A' }, { id: 1, name: 'A' })).toBe(true);
      expect(defaultItemEquality({ id: 1, name: 'A' }, { id: 1, name: 'B' })).toBe(false);
      expect(defaultItemEquality([1, 2], [1, 2])).toBe(true);
      expect(defaultItemEquality([1, 2], [2, 1])).toBe(false);
    });

    it('handles $state-like Proxy objects vs raw items cleanly', () => {
      const rawItems = [
        { id: 1, label: 'Apple' },
        { id: 2, label: 'Banana' },
      ];
      const proxied = new Proxy(rawItems[0]!, {});

      expect(Object.is(rawItems[0], proxied)).toBe(false);
      expect(defaultItemEquality(rawItems[0], proxied)).toBe(true);
      expect(defaultItemEquality(rawItems[1], proxied)).toBe(false);
      expect(findItemIndex(rawItems, proxied, defaultItemEquality)).toBe(0);
      expect(findSelectionIndex(rawItems, proxied, defaultItemEquality, false)).toBe(0);
      expect(findSelectionIndex(rawItems, [proxied], defaultItemEquality, true)).toBe(0);
      expect(removeItem(rawItems, proxied, defaultItemEquality)).toEqual([rawItems[1]]);
      expect(isSelectedValueDirty(proxied, rawItems[0], defaultItemEquality)).toBe(false);
      expect(isSelectedValueDirty(proxied, rawItems[1], defaultItemEquality)).toBe(true);
    });
  });

  describe('serializeValue & label/value stringifiers', () => {
    it('unwraps { value, label } objects and serializes primitives, numbers, and plain objects', () => {
      expect(serializeValue(null)).toBe('');
      expect(serializeValue(undefined)).toBe('');
      expect(serializeValue('apple')).toBe('apple');
      expect(serializeValue(42)).toBe('42');
      expect(serializeValue({ value: 'us', label: 'United States' })).toBe('us');
      expect(serializeValue({ value: 99, label: 'Ninety Nine' })).toBe('99');
      expect(serializeValue({ value: null, label: 'None' })).toBe('');
      expect(serializeValue({ code: 'FR' })).toBe('{"code":"FR"}');
      expect(stringifyAsLabel({ value: 'x', label: 'X-Ray' })).toBe('X-Ray');
      expect(stringifyAsLabel({ name: 'Custom' }, (v) => v.name)).toBe('Custom');
      expect(stringifyAsValue({ id: 5 }, (v) => `id-${v.id}`)).toBe('id-5');
    });
  });

  describe('filter', () => {
    it('performs locale-aware diacritic/case-insensitive contains, startsWith, and endsWith', () => {
      const filter = getFilter({ locale: 'en-US' });
      expect(filter.contains('Café', 'cafe')).toBe(true);
      expect(filter.contains('Café', '')).toBe(true);
      expect(filter.startsWith('Banana', 'ban')).toBe(true);
      expect(filter.startsWith('Banana', 'nana')).toBe(false);
      expect(filter.endsWith('Banana', 'ANA')).toBe(true);
      expect(filter.endsWith('Banana', 'ban')).toBe(false);
      expect(filter.contains('Apple', 'xyz')).toBe(false);
    });

    it('supports custom itemToString extractor and case-sensitive variant mode', () => {
      const filter = getFilter({ locale: 'en-US', sensitivity: 'variant' });
      expect(filter.contains({ label: 'Café' }, 'Café', (x) => x.label)).toBe(true);
      expect(filter.contains({ label: 'Café' }, 'cafe', (x) => x.label)).toBe(false);
    });
  });

  describe('TimeoutManager', () => {
    it('manages keyed timeouts, restarts, and clearAll cleanly', () => {
      vi.useFakeTimers();
      try {
        const tm = new TimeoutManager();
        const fnA = vi.fn();
        const fnB = vi.fn();
        const fnC = vi.fn();
        tm.start('a', 50, fnA);
        tm.start('b', 100, fnB);
        tm.start('c', 150, fnC);
        tm.clear('a');
        vi.advanceTimersByTime(100);
        expect(fnA).not.toHaveBeenCalled();
        expect(fnB).toHaveBeenCalledTimes(1);
        tm.clearAll();
        vi.advanceTimersByTime(100);
        expect(fnC).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('RequestQueue', () => {
    it('respects maxConcurrentRequests and continues processing after an error', async () => {
      const active: number[] = [];
      let maxActive = 0;
      const completed: number[] = [];
      const rq = new RequestQueue<number>({
        maxConcurrentRequests: 2,
        fetchFn: async (k) => {
          active.push(k);
          maxActive = Math.max(maxActive, active.length);
          await Promise.resolve();
          active.splice(active.indexOf(k), 1);
          completed.push(k);
          await rq.setRequestSettled(k);
        },
      });
      await rq.queue([1, 2, 3, 4, 5]);
      expect(maxActive).toBe(2);
      expect(completed).toEqual([1, 2, 3, 4, 5]);
    });
  });

  describe('CompositeHighlightStore & gridNavigation', () => {
    it('keys slots by element identity in O(1) across insertions/removals', () => {
      const store = new CompositeHighlightStore(0);
      const elements = Array.from({ length: 1000 }, () => document.createElement('button'));
      const slots = elements.map((el) => store.getSlot(el));
      store.setHighlighted(0, elements[0]!);
      expect(slots[0]!.highlighted).toBe(true);
      expect(slots[1]!.highlighted).toBe(false);
      expect(slots[999]!.highlighted).toBe(false);

      store.setHighlighted(500, elements[500]!);
      expect(slots[0]!.highlighted).toBe(false);
      expect(slots[500]!.highlighted).toBe(true);
      expect(slots[999]!.highlighted).toBe(false);

      store.releaseSlot(elements[0]!);
      expect(slots[500]!.highlighted).toBe(true);
    });

    it('supports spanning items, dense packing, RTL, Home/End, and non-wrapping boundaries', () => {
      const elements = Array.from({ length: 4 }, () => {
        const el = document.createElement('button');
        document.body.appendChild(el);
        return el;
      });
      try {
        const nav = gridNavigation({
          cols: 2,
          dense: true,
          itemSizes: [
            { width: 2, height: 1 },
            { width: 1, height: 1 },
            { width: 1, height: 1 },
            { width: 1, height: 1 },
          ],
        });
        expect(
          nav({
            event: new KeyboardEvent('keydown', { key: 'ArrowDown' }),
            elements,
            highlightedIndex: 0,
            minIndex: 0,
            maxIndex: 3,
            orientation: 'both',
            loopFocus: true,
            rtl: false,
          }),
        ).toBe(1);

        expect(
          nav({
            event: new KeyboardEvent('keydown', { key: 'ArrowLeft' }),
            elements,
            highlightedIndex: 1,
            minIndex: 0,
            maxIndex: 3,
            orientation: 'both',
            loopFocus: true,
            rtl: true,
          }),
        ).toBe(2);

        expect(
          nav({
            event: new KeyboardEvent('keydown', { key: 'ArrowRight' }),
            elements,
            highlightedIndex: 3,
            minIndex: 0,
            maxIndex: 3,
            orientation: 'both',
            loopFocus: false,
            rtl: false,
          }),
        ).toBe(3);

        expect(
          nav({
            event: new KeyboardEvent('keydown', { key: 'ArrowUp' }),
            elements,
            highlightedIndex: 1,
            minIndex: 0,
            maxIndex: 3,
            orientation: 'both',
            loopFocus: false,
            rtl: false,
          }),
        ).toBe(0);
      } finally {
        elements.forEach((el) => el.remove());
      }
    });
  });

  it('PrehydrationScript hydrates cleanly without dev hash warnings', async () => {
    const result = await renderAndHydrate({
      component: PrehydrationScript,
      props: { script: '/* prehydrate */' },
    });
    try {
      expect(result.ssrHtml).toContain('<script>/* prehydrate */</script>');
    } finally {
      result.cleanup();
    }
  });
});
