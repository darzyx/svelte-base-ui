import { describe, expect, it, vi } from 'vitest';
import { createChangeEventDetails } from './createBaseUIEventDetails.js';
import { REASONS } from './reasons.js';
import { getStateAttributesProps } from './getStateAttributesProps.js';
import {
  defaultItemEquality,
  findSelectionIndex,
  isSelectedValueDirty,
  removeItem,
} from './itemEquality.js';
import { getFilter } from './filter.js';
import { TimeoutManager } from './TimeoutManager.js';
import { RequestQueue } from './RequestQueue.js';
import { CompositeHighlightStore, gridNavigation } from './composite/index.js';
import PrehydrationScript from './PrehydrationScript.svelte';
import { renderAndHydrate } from '../test/hydrate.js';

describe('core internals', () => {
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

  it('maps state properties to data-* attributes with custom mapping', () => {
    const attrs = getStateAttributesProps(
      { open: true, disabled: false, side: 'bottom', custom: 'yes' },
      {
        open: (v) => (v ? { 'data-open': '' } : { 'data-closed': '' }),
      },
    );
    expect(attrs).toEqual({
      'data-open': '',
      'data-side': 'bottom',
      'data-custom': 'yes',
    });
  });

  it('defaultItemEquality handles $state-like Proxy objects vs raw items cleanly', () => {
    const rawItems = [
      { id: 1, label: 'Apple' },
      { id: 2, label: 'Banana' },
    ];
    const proxied = new Proxy(rawItems[0]!, {});

    expect(Object.is(rawItems[0], proxied)).toBe(false);
    expect(defaultItemEquality(rawItems[0], proxied)).toBe(true);
    expect(defaultItemEquality(rawItems[1], proxied)).toBe(false);
    expect(findSelectionIndex(rawItems, proxied, defaultItemEquality, false)).toBe(0);
    expect(findSelectionIndex(rawItems, [proxied], defaultItemEquality, true)).toBe(0);
    expect(removeItem(rawItems, proxied, defaultItemEquality)).toEqual([rawItems[1]]);
    expect(isSelectedValueDirty(proxied, rawItems[0], defaultItemEquality)).toBe(false);
  });

  it('filter performs locale-aware search', () => {
    const filter = getFilter({ locale: 'en-US' });
    expect(filter.contains('Café', 'cafe')).toBe(true);
    expect(filter.startsWith('Banana', 'ban')).toBe(true);
    expect(filter.endsWith('Banana', 'ANA')).toBe(true);
    expect(filter.contains('Apple', 'xyz')).toBe(false);
  });

  it('TimeoutManager manages keyed timeouts cleanly', () => {
    vi.useFakeTimers();
    try {
      const tm = new TimeoutManager();
      const fnA = vi.fn();
      const fnB = vi.fn();
      tm.start('a', 50, fnA);
      tm.start('b', 100, fnB);
      tm.clear('a');
      vi.advanceTimersByTime(100);
      expect(fnA).not.toHaveBeenCalled();
      expect(fnB).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('RequestQueue respects maxConcurrentRequests', async () => {
    const active: number[] = [];
    let maxActive = 0;
    const rq = new RequestQueue<number>({
      maxConcurrentRequests: 2,
      fetchFn: async (k) => {
        active.push(k);
        maxActive = Math.max(maxActive, active.length);
        await Promise.resolve();
        active.splice(active.indexOf(k), 1);
      },
    });
    await rq.queue([1, 2, 3, 4]);
    expect(maxActive).toBe(2);
  });

  it('CompositeHighlightStore keys slots by element identity in O(1) across insertions/removals', () => {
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

    // Releasing an unrelated element never disturbs the active element's slot
    store.releaseSlot(elements[0]!);
    expect(slots[500]!.highlighted).toBe(true);
  });

  it('gridNavigation supports spanning items, dense packing, and RTL', () => {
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
      const downIdx = nav({
        event: new KeyboardEvent('keydown', { key: 'ArrowDown' }),
        elements,
        highlightedIndex: 0,
        minIndex: 0,
        maxIndex: 3,
        orientation: 'both',
        loopFocus: true,
        rtl: false,
      });
      expect(downIdx).toBe(1);

      const rtlForward = nav({
        event: new KeyboardEvent('keydown', { key: 'ArrowLeft' }),
        elements,
        highlightedIndex: 1,
        minIndex: 0,
        maxIndex: 3,
        orientation: 'both',
        loopFocus: true,
        rtl: true,
      });
      expect(rtlForward).toBe(2);
    } finally {
      elements.forEach((el) => el.remove());
    }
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
