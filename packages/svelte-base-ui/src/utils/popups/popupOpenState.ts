import type { CollisionAvoidance } from '../../internals/createAnchorPositioning.svelte.js';
import { REASONS } from '../../internals/reasons.js';

/**
 * Duration in milliseconds after a hover-open during which clicking the trigger
 * keeps the popup open instead of immediately toggling it closed.
 */
export const PATIENT_CLICK_THRESHOLD = 500;

export const POPUP_COLLISION_AVOIDANCE: CollisionAvoidance = {
  side: 'flip',
  align: 'flip',
  fallbackAxisSide: 'end',
};

/**
 * Whether an open-change reason represents a keyboard click (Enter/Space on trigger or item).
 */
export function isKeyboardClick(reason: string | null, event: Event | undefined): boolean {
  return (
    (reason === REASONS.triggerPress || reason === REASONS.itemPress) &&
    event != null &&
    'detail' in event &&
    (event as UIEvent).detail === 0
  );
}

/**
 * The `instantType` of a popup that opens on press, such as a menu or a select. A keyboard press
 * on the trigger or an item, an arrow-key list navigation open, and a close with Escape or
 * arrow-key list navigation skip the transition.
 */
export function getPressPopupInstantType(
  nextOpen: boolean,
  reason: string | null,
  event: Event | undefined,
): 'click' | 'dismiss' | undefined {
  if (isKeyboardClick(reason, event) || (nextOpen && reason === REASONS.listNavigation)) {
    return 'click';
  }
  if (
    !nextOpen &&
    (reason === REASONS.escapeKey || reason === REASONS.listNavigation || reason == null)
  ) {
    return 'dismiss';
  }
  return undefined;
}

/**
 * Attaches `preventUnmountOnClose()` to a change event details object and returns
 * a reader indicating whether the listener opted out of automatic unmount.
 */
export function attachPreventUnmountOnClose<T extends Record<string, any>>(
  eventDetails: T,
): () => boolean {
  let prevent = false;
  (eventDetails as T & { preventUnmountOnClose: () => void }).preventUnmountOnClose = () => {
    prevent = true;
  };
  return () => prevent;
}
