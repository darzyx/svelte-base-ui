import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addEventListener } from './addEventListener.js';
import { areArraysEqual } from './areArraysEqual.js';
import { AnimationFrame, resetAnimationFrameScheduler } from './animationFrame.svelte.js';
import { clamp } from './clamp.js';
import { EMPTY_ARRAY, EMPTY_OBJECT } from './empty.js';
import { formatNumber, getFormatter } from './formatNumber.js';
import { getDefaultFormSubmitter } from './getDefaultFormSubmitter.js';
import { mergeCleanups } from './mergeCleanups.js';
import { closest, getTarget } from './shadowDom.js';
import { stringifyLocale } from './stringifyLocale.js';

describe('addEventListener', () => {
  it('adds the listener and returns an unsubscribe function', () => {
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as EventTarget;
    const listener = vi.fn();
    const options = { capture: true, passive: false };

    const unsubscribe = addEventListener(target, 'click', listener, options);
    expect(target.addEventListener).toHaveBeenCalledWith('click', listener, options);

    unsubscribe();
    expect(target.removeEventListener).toHaveBeenCalledWith('click', listener, options);
  });
});

describe('areArraysEqual', () => {
  it('returns true for arrays with the same elements in the same order', () => {
    expect(areArraysEqual([1, 2, 3], [1, 2, 3])).toBe(true);
  });

  it('returns false when elements differ', () => {
    expect(areArraysEqual([1, 2, 3], [1, 2, 4])).toBe(false);
  });

  it('returns false when lengths differ', () => {
    expect(areArraysEqual([1, 2, 3], [1, 2])).toBe(false);
  });

  it('returns true for the same array reference', () => {
    const arr = [1, 2, 3];
    expect(areArraysEqual(arr, arr)).toBe(true);
  });

  it('returns true for two empty arrays', () => {
    expect(areArraysEqual([], [])).toBe(true);
  });

  it('treats NaN as equal to NaN (Object.is semantics)', () => {
    expect(areArraysEqual([NaN], [NaN])).toBe(true);
  });

  it('treats 0 as different from -0 (Object.is semantics)', () => {
    expect(areArraysEqual([0], [-0])).toBe(false);
  });

  it('compares by reference by default', () => {
    expect(areArraysEqual([{ id: 1 }], [{ id: 1 }])).toBe(false);
  });

  it('uses the provided comparer', () => {
    const a = [{ id: 1 }, { id: 2 }];
    const b = [{ id: 1 }, { id: 2 }];
    expect(areArraysEqual(a, b, (x, y) => x.id === y.id)).toBe(true);
  });

  it('lets the provided comparer override Object.is semantics', () => {
    expect(areArraysEqual([0], [-0], (a, b) => a === b)).toBe(true);
  });

  it('consults the provided comparer even for the same array reference', () => {
    const arr = [1, 2, 3];
    const itemComparer = vi.fn(() => false);
    expect(areArraysEqual(arr, arr, itemComparer)).toBe(false);
    expect(itemComparer).toHaveBeenCalled();
  });
});

describe('clamp', () => {
  it('clamps a value based on min and max', () => {
    expect(clamp(1, 2, 4)).toBe(2);
    expect(clamp(5, 2, 4)).toBe(4);
    expect(clamp(-5, -1, 5)).toBe(-1);
  });
});

describe('empty', () => {
  it('keeps the shared EMPTY_ARRAY frozen', () => {
    expect(Object.isFrozen(EMPTY_ARRAY)).toBe(true);
    expect(EMPTY_ARRAY).toHaveLength(0);
  });

  it('keeps the shared EMPTY_OBJECT frozen', () => {
    expect(Object.isFrozen(EMPTY_OBJECT)).toBe(true);
  });
});

describe('formatNumber', () => {
  const getOptions = (): Intl.NumberFormatOptions => ({
    currency: 'USD',
    style: 'currency',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  describe('getFormatter', () => {
    it('caches the formatter based on options', () => {
      const formatter1 = getFormatter(undefined, getOptions());
      const formatter2 = getFormatter(undefined, getOptions());
      expect(formatter1).toBe(formatter2);
    });

    it('caches different Intl.Locale objects separately', () => {
      const formatter1 = getFormatter(new Intl.Locale('fr-FR'), getOptions());
      const formatter2 = getFormatter(new Intl.Locale('en-US'), getOptions());

      expect(formatter1).not.toBe(formatter2);
      expect(formatter1.resolvedOptions().locale).toBe('fr-FR');
      expect(formatter2.resolvedOptions().locale).toBe('en-US');
    });
  });

  describe('formatNumber', () => {
    it('formats a number', () => {
      const expected = new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
      }).format(1234.56);
      expect(formatNumber(1234.56, undefined, getOptions())).toBe(expected);
    });

    it('formats a number with different options', () => {
      expect(formatNumber(0.1234, 'en-US', { style: 'percent' })).toBe('12%');
    });

    it('returns an empty string for null', () => {
      expect(formatNumber(null, 'en-US', getOptions())).toBe('');
    });
  });
});

describe('getDefaultFormSubmitter', () => {
  function setup(html: string) {
    document.body.innerHTML = html;
    return document.querySelector<HTMLFormElement>('#test-form')!;
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the first submit button associated with the form', () => {
    const form = setup(`
      <button id="external-before" form="test-form" type="submit">External before</button>
      <form id="test-form">
        <input type="checkbox" />
        <button id="internal" type="submit">Internal</button>
      </form>
    `);
    expect(getDefaultFormSubmitter(form)).toBe(document.querySelector('#external-before'));
  });

  it('returns a disabled submit button when it is first in form.elements', () => {
    const form = setup(`
      <form id="test-form">
        <button id="disabled" type="submit" disabled>Disabled</button>
        <button id="enabled" type="submit">Enabled</button>
      </form>
    `);
    expect(getDefaultFormSubmitter(form)).toBe(document.querySelector('#disabled'));
  });

  it('supports buttons with the default submit type', () => {
    const form = setup(`
      <form id="test-form">
        <button id="default">Default</button>
        <button id="explicit" type="submit">Explicit</button>
      </form>
    `);
    expect(getDefaultFormSubmitter(form)).toBe(document.querySelector('#default'));
  });

  it('supports input submitters from form.elements and ignores non-submit controls', () => {
    const form = setup(`
      <form id="test-form">
        <button id="button" type="button">Button</button>
        <input id="reset" type="reset" />
        <input id="submit" type="submit" />
      </form>
    `);
    expect(getDefaultFormSubmitter(form)).toBe(document.querySelector('#submit'));
  });

  it('returns null when there is no default submitter', () => {
    const form = setup(`
      <form id="test-form">
        <input type="checkbox" />
        <button type="button">Button</button>
      </form>
    `);
    expect(getDefaultFormSubmitter(form)).toBe(null);
  });
});

describe('mergeCleanups', () => {
  it('calls each cleanup in order and skips empty values', () => {
    const first = vi.fn();
    const second = vi.fn();

    mergeCleanups(first, undefined, false, null, second)();

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first.mock.invocationCallOrder[0]!).toBeLessThan(second.mock.invocationCallOrder[0]!);
  });
});

describe('shadow DOM utilities', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('closest', () => {
    it('finds an ancestor across nested shadow roots from a non-Element node', () => {
      const button = document.createElement('button');
      const outerHost = document.createElement('span');
      const innerHost = document.createElement('span');
      const target = document.createTextNode('target');

      document.body.appendChild(button);
      button.appendChild(outerHost);
      outerHost.attachShadow({ mode: 'open' }).appendChild(innerHost);
      innerHost.attachShadow({ mode: 'open' }).appendChild(target);

      expect(closest(target, 'button')).toBe(button);
    });

    it('follows the composed tree through slots', () => {
      const host = document.createElement('span');
      const target = document.createElement('span');
      const shadowAncestor = document.createElement('div');
      const slot = document.createElement('slot');

      shadowAncestor.dataset.testid = 'shadow-ancestor';
      shadowAncestor.appendChild(slot);
      host.attachShadow({ mode: 'open' }).appendChild(shadowAncestor);
      host.appendChild(target);
      document.body.appendChild(host);

      expect(closest(target, '[data-testid="shadow-ancestor"]')).toBe(shadowAncestor);
    });

    it('returns null for a detached node instead of falling back to the document element', () => {
      document.documentElement.classList.add('match');
      const element = document.createElement('div');

      expect(closest(element, '.match')).toBeNull();
      document.documentElement.classList.remove('match');
    });

    it('preserves native selector validation', () => {
      const element = document.createElement('div');
      expect(() => closest(element, '[')).toThrow();
    });

    it('finds an interactive ancestor outside a composed event target shadow root', () => {
      const button = document.createElement('button');
      let matchedElement: Element | null = null;
      const listener = vi.fn((event: Event) => {
        matchedElement = closest(getTarget(event) as Node, 'button');
      });
      const host = document.createElement('span');
      const target = document.createElement('span');

      document.body.appendChild(button);
      button.appendChild(host);
      host.attachShadow({ mode: 'open' }).appendChild(target);
      button.addEventListener('pointerdown', listener);

      target.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));

      expect(listener).toHaveBeenCalledOnce();
      expect(matchedElement).toBe(button);
    });
  });

  describe('getTarget', () => {
    it('returns the composed-path target while the event is being dispatched', () => {
      const parent = document.createElement('div');
      const child = document.createElement('span');
      parent.appendChild(child);
      document.body.appendChild(parent);

      let target: EventTarget | null = null;
      parent.addEventListener('click', (event) => {
        target = getTarget(event);
      });
      child.dispatchEvent(new Event('click', { bubbles: true }));

      expect(target).toBe(child);
      parent.remove();
    });

    it('falls back to `target` once dispatch has completed', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      const event = new Event('click');
      element.dispatchEvent(event);

      expect(event.composedPath()).toHaveLength(0);
      expect(getTarget(event)).toBe(element);
      element.remove();
    });
  });
});

describe('stringifyLocale', () => {
  it('stringifies Intl locale arguments for cache keys', () => {
    expect(stringifyLocale()).toBe('');
    expect(stringifyLocale('en-US')).toBe('en-US');
    expect(stringifyLocale(new Intl.Locale('fr-FR'))).toBe('fr-FR');
    expect(stringifyLocale(['fr-FR', new Intl.Locale('en-US')])).toBe('fr-FR,en-US');
  });
});

describe('AnimationFrame', () => {
  beforeEach(() => {
    resetAnimationFrameScheduler();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetAnimationFrameScheduler();
  });

  it('keeps callback accounting correct when a frame is canceled more than once', () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      callbacks.push(callback);
      return callbacks.length;
    });

    const firstId = AnimationFrame.request(() => {});
    AnimationFrame.cancel(firstId);
    AnimationFrame.cancel(firstId);

    const secondCallback = vi.fn();
    AnimationFrame.request(secondCallback);

    callbacks[0]?.(0);

    expect(secondCallback).toHaveBeenCalledTimes(1);
  });
});
