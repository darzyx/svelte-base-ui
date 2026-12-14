import type { TransitionStatus } from './stateAttributesMapping.js';
import { DISABLED_TRANSITIONS_STYLE } from './constants.js';

export function getDisabledMountTransitionStyles(
  transitionStatus: TransitionStatus,
): Record<string, any> | undefined {
  if (transitionStatus === 'starting' || transitionStatus === 'ending') {
    return undefined;
  }
  return DISABLED_TRANSITIONS_STYLE;
}
