import type { CollisionAvoidance } from '../../internals/createAnchorPositioning.svelte.js';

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
