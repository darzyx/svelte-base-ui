import { REASONS } from '../../internals/reasons.js';
import type { MenuStore } from '../store/MenuStore.svelte.js';
import type { MenuOrientation } from '../types.js';

export interface MoveHighlightOptions {
  orientation: MenuOrientation;
  rtl: boolean;
  loopFocus: boolean;
  /** Whether the menu's navigation escapes to its input at either end instead of wrapping. */
  allowEscape: boolean;
}

export function isMainOrientationKey(key: string, orientation: MenuOrientation): boolean {
  return orientation === 'horizontal'
    ? key === 'ArrowLeft' || key === 'ArrowRight'
    : key === 'ArrowUp' || key === 'ArrowDown';
}

export function isMainOrientationToEndKey(
  key: string,
  orientation: MenuOrientation,
  rtl: boolean,
): boolean {
  if (orientation === 'horizontal') {
    return rtl ? key === 'ArrowLeft' : key === 'ArrowRight';
  }
  return key === 'ArrowDown';
}

export function isCrossOrientationOpenKey(
  key: string,
  orientation: MenuOrientation,
  rtl: boolean,
): boolean {
  if (orientation === 'horizontal') {
    return key === 'ArrowDown';
  }
  return rtl ? key === 'ArrowLeft' : key === 'ArrowRight';
}

export function isCrossOrientationCloseKey(
  key: string,
  orientation: MenuOrientation,
  rtl: boolean,
): boolean {
  if (orientation === 'horizontal') {
    return key === 'ArrowUp';
  }
  return rtl ? key === 'ArrowRight' : key === 'ArrowLeft';
}

/**
 * Moves a menu's highlight from `item` one step in the direction of a main-orientation arrow key,
 * with the same step as the menu's own list navigation, and returns the newly highlighted item.
 * A step that would leave a menu whose navigation escapes to its input keeps the highlight.
 */
export function moveHighlightFrom(
  store: MenuStore<any>,
  item: HTMLElement,
  event: KeyboardEvent,
  options: MoveHighlightOptions,
): HTMLElement | undefined {
  const { orientation, rtl, loopFocus, allowEscape } = options;
  const items = store.getFocusableItems();
  if (items.length === 0) {
    return undefined;
  }

  const currentIdx = items.findIndex((entry) => entry.element === item);
  if (currentIdx === -1) {
    return undefined;
  }

  const decrement = !isMainOrientationToEndKey(event.key, orientation, rtl);
  let nextIdx = currentIdx + (decrement ? -1 : 1);

  if (nextIdx < 0 || nextIdx >= items.length) {
    if (allowEscape) {
      // A step that would escape to the input keeps the current highlight instead of wrapping.
      return item;
    }
    if (loopFocus) {
      nextIdx = decrement ? items.length - 1 : 0;
    } else {
      nextIdx = Math.max(0, Math.min(items.length - 1, nextIdx));
    }
  }

  const next = items[nextIdx]?.element;
  if (next) {
    store.setHighlightedElement(next, !store.virtualFocus, false, REASONS.keyboard, event);
    next.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  return next;
}
