import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { getDecimalPrecision, shiftDecimal } from './decimal.js';
import { formatRangeValue } from './formatRangeValue.js';
import {
  getMaxScrollOffset,
  normalizeScrollOffset,
  SCROLL_EDGE_TOLERANCE_PX,
} from './scrollEdges.js';
import { visuallyHidden, visuallyHiddenInputPinned } from './visuallyHidden.js';
import { handleHiddenInputInvalid } from '../internals/handleHiddenInputInvalid.js';
import { getHiddenInputType } from '../internals/getHiddenInputType.js';
import { resolveRenderedId } from '../internals/resolveRenderedId.svelte.js';
import { resolveRenderedAriaLabel } from '../internals/resolveRenderedAriaLabel.js';
import { adaptiveOrigin } from './adaptiveOriginMiddleware.js';
import {
  isEventFromCurrentTarget,
  isEventTargetWithin,
  isInteractiveElement,
} from '../floating/utils/element.js';
import { markOthers } from '../floating/utils/markOthers.js';
import { activeElement } from './shadowDom.js';
import { getPressPopupInstantType, isKeyboardClick } from './popups/popupOpenState.js';
import { isKeyboardOpen } from './isKeyboardOpen.js';
import { REASONS } from '../internals/reasons.js';
import { renderAndHydrate } from '../test/hydrate.js';
import FormatLocaleHost from './__fixtures__/FormatLocaleHost.svelte';

describe('v1.10.0 core utilities & internals', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
  });

  describe('decimal', () => {
    it('computes decimal precision for integers, decimals, and scientific notation', () => {
      expect(getDecimalPrecision(5)).toBe(0);
      expect(getDecimalPrecision(0.1)).toBe(1);
      expect(getDecimalPrecision(0.05)).toBe(2);
      expect(getDecimalPrecision(1e-7)).toBe(7);
      expect(getDecimalPrecision(1.25e-5)).toBe(7);
      expect(getDecimalPrecision(1e3)).toBe(0);
    });

    it('shifts decimals without floating-point drift', () => {
      expect(shiftDecimal(0.1, 1)).toBe(1);
      expect(shiftDecimal(1.23, 2)).toBe(123);
      expect(shiftDecimal(123, -2)).toBe(1.23);
      expect(shiftDecimal(5, 0)).toBe(5);
      expect(shiftDecimal(1e-7, 7)).toBe(1);
    });
  });

  describe('formatRangeValue', () => {
    it('returns empty string for null values and formats percentage or custom format', () => {
      expect(formatRangeValue(null, 50, 'en-US', undefined)).toBe('');
      expect(formatRangeValue(50, null, 'en-US', undefined)).toBe('');
      expect(formatRangeValue(50, 50, 'en-US', undefined)).toBe('50%');
      expect(
        formatRangeValue(50, 50, 'en-US', { style: 'unit', unit: 'kilogram' }),
      ).toContain('50');
    });
  });

  describe('createFormatLocale', () => {
    it('returns en-US during SSR and switches to runtime locale after hydration', async () => {
      const reads: Array<Intl.LocalesArgument | undefined> = [];
      const result = await renderAndHydrate({
        component: FormatLocaleHost,
        props: {
          locale: undefined,
          onRead: (val: Intl.LocalesArgument | undefined) => reads.push(val),
        },
      });
      try {
        expect(result.ssrHtml).toContain('en-US');
        expect(screen.getByTestId('locale').textContent).toBe('undefined');
        expect(reads.at(-1)).toBeUndefined();
      } finally {
        result.cleanup();
      }
    });

    it('preserves explicit locale across SSR and hydration', async () => {
      const result = await renderAndHydrate({
        component: FormatLocaleHost,
        props: { locale: 'fr-FR' },
      });
      try {
        expect(result.ssrHtml).toContain('fr-FR');
        expect(screen.getByTestId('locale').textContent).toBe('fr-FR');
      } finally {
        result.cleanup();
      }
    });

    it('uses runtime locale on client-only mount', () => {
      render(FormatLocaleHost, { props: { locale: undefined } });
      expect(screen.getByTestId('locale').textContent).toBe('undefined');
    });
  });

  describe('scrollEdges', () => {
    it('clamps max scroll offset and normalizes values within edge tolerance', () => {
      expect(SCROLL_EDGE_TOLERANCE_PX).toBe(1);
      expect(getMaxScrollOffset(100, 120)).toBe(0);
      expect(getMaxScrollOffset(300, 100)).toBe(200);
      expect(normalizeScrollOffset(0.5, 200)).toBe(0);
      expect(normalizeScrollOffset(199.4, 200)).toBe(200);
      expect(normalizeScrollOffset(100, 200)).toBe(100);
      expect(normalizeScrollOffset(50, 0)).toBe(0);
    });
  });

  describe('visuallyHidden & hidden input helpers', () => {
    it('positions visuallyHidden at top -1 and pins unnamed hidden inputs at 0x0 top 0', () => {
      expect(visuallyHidden.top).toBe(-1);
      expect(visuallyHiddenInputPinned.width).toBe(0);
      expect(visuallyHiddenInputPinned.height).toBe(0);
      expect(visuallyHiddenInputPinned.top).toBe(0);
    });

    it('grows zero-sized hidden input to 1px on invalid event', () => {
      const input = document.createElement('input');
      input.style.width = '0px';
      input.style.height = '0px';
      const event = { currentTarget: input } as unknown as Event & {
        currentTarget: HTMLInputElement;
      };
      handleHiddenInputInvalid(event);
      expect(input.style.width).toBe('1px');
      expect(input.style.height).toBe('1px');
    });

    it('returns type="hidden" only when input is not needed for form/field/focus features', () => {
      expect(getHiddenInputType(false, undefined, undefined, false, false)).toBe('hidden');
      expect(getHiddenInputType(true, undefined, undefined, false, false)).toBeUndefined();
      expect(getHiddenInputType(false, 'country', undefined, false, false)).toBeUndefined();
      expect(getHiddenInputType(false, undefined, 'country', false, false)).toBeUndefined();
      expect(getHiddenInputType(false, undefined, undefined, true, false)).toBeUndefined();
      expect(getHiddenInputType(false, undefined, undefined, false, true)).toBeUndefined();
    });
  });

  describe('resolveRenderedId & resolveRenderedAriaLabel', () => {
    it('keeps fallback when id is undefined and preserves explicit empty string', () => {
      expect(resolveRenderedId({}, 'gen-1')).toBe('gen-1');
      expect(resolveRenderedId({ id: undefined }, 'gen-1')).toBe('gen-1');
      expect(resolveRenderedId({ id: 'custom' }, 'gen-1')).toBe('custom');
      expect(resolveRenderedId({ id: '' }, 'gen-1')).toBe('');
    });

    it('resolves explicit aria-label prop', () => {
      expect(resolveRenderedAriaLabel({})).toBeUndefined();
      expect(resolveRenderedAriaLabel({ 'aria-label': 'Accept terms' })).toBe('Accept terms');
    });
  });

  describe('adaptiveOrigin', () => {
    it('rounds coordinates to device pixels', async () => {
      const floating = document.createElement('div');
      document.body.appendChild(floating);
      const originalDpr = window.devicePixelRatio;
      Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true });
      try {
        const result = await adaptiveOrigin.fn({
          x: 10.33,
          y: 20.74,
          placement: 'bottom',
          rects: {
            reference: { x: 0, y: 0, width: 50, height: 20 },
            floating: { x: 0, y: 0, width: 100, height: 40 },
          },
          elements: { floating, reference: document.createElement('button') },
        } as any);
        expect(result.x).toBe(10.5);
        expect(result.y).toBe(20.5);
        expect(result.data).toEqual({ left: '10.5px', top: '20.5px' });
      } finally {
        Object.defineProperty(window, 'devicePixelRatio', {
          value: originalDpr,
          configurable: true,
        });
      }
    });
  });

  describe('element & shadowDom helpers', () => {
    it('scopes isInteractiveElement to boundary', () => {
      const button = document.createElement('button');
      const innerSpan = document.createElement('span');
      const nestedLink = document.createElement('a');
      nestedLink.href = '#';
      button.appendChild(innerSpan);
      button.appendChild(nestedLink);
      document.body.appendChild(button);

      expect(isInteractiveElement(innerSpan)).toBe(true);
      expect(isInteractiveElement(innerSpan, button)).toBe(false);
      expect(isInteractiveElement(nestedLink, button)).toBe(true);
    });

    it('uses shadow-DOM-safe contains fallback in isEventTargetWithin', () => {
      const host = document.createElement('div');
      const shadow = host.attachShadow({ mode: 'open' });
      const inner = document.createElement('button');
      shadow.appendChild(inner);
      document.body.appendChild(host);

      const fakeEvent = { target: inner } as unknown as Event;
      expect(isEventTargetWithin(fakeEvent, host)).toBe(true);
      expect(isEventFromCurrentTarget({ target: inner, currentTarget: host } as any)).toBe(true);
    });

    it('resolves activeElement starting from an element inside a closed shadow root', () => {
      const host = document.createElement('div');
      const closedShadow = host.attachShadow({ mode: 'closed' });
      const btn = document.createElement('button');
      closedShadow.appendChild(btn);
      document.body.appendChild(host);
      btn.focus();

      expect(activeElement(btn)).toBe(btn);
    });
  });

  describe('markOthers', () => {
    it('hides aria-live="off" elements while preserving polite/assertive live regions', () => {
      const dialog = document.createElement('div');
      const liveOff = document.createElement('div');
      liveOff.setAttribute('aria-live', 'off');
      const liveOffUpper = document.createElement('div');
      liveOffUpper.setAttribute('aria-live', 'OFF');
      const livePolite = document.createElement('div');
      livePolite.setAttribute('aria-live', 'polite');

      document.body.append(dialog, liveOff, liveOffUpper, livePolite);

      const undo = markOthers([dialog], { ariaHidden: true, mark: false });
      try {
        expect(liveOff.getAttribute('aria-hidden')).toBe('true');
        expect(liveOffUpper.getAttribute('aria-hidden')).toBe('true');
        expect(livePolite.getAttribute('aria-hidden')).toBeNull();
      } finally {
        undo();
      }

      expect(liveOff.getAttribute('aria-hidden')).toBeNull();
      expect(liveOffUpper.getAttribute('aria-hidden')).toBeNull();
    });
  });

  describe('press popup instant type & isKeyboardOpen', () => {
    it('marks arrow-key list navigation open and close as instant', () => {
      const keyEvent = new KeyboardEvent('keydown', { key: 'ArrowDown' });
      expect(getPressPopupInstantType(true, REASONS.listNavigation, keyEvent)).toBe('click');
      expect(getPressPopupInstantType(false, REASONS.listNavigation, keyEvent)).toBe('dismiss');
      expect(getPressPopupInstantType(false, REASONS.escapeKey, keyEvent)).toBe('dismiss');
      expect(isKeyboardOpen(REASONS.listNavigation, keyEvent)).toBe(true);

      const kbClick = new MouseEvent('click', { detail: 0 });
      expect(isKeyboardClick(REASONS.triggerPress, kbClick)).toBe(true);
      expect(isKeyboardOpen(REASONS.triggerPress, kbClick)).toBe(true);

      const pointerClick = new MouseEvent('click', { detail: 1 });
      expect(isKeyboardClick(REASONS.triggerPress, pointerClick)).toBe(false);
      expect(isKeyboardOpen(REASONS.triggerPress, pointerClick)).toBe(false);
    });
  });
});
