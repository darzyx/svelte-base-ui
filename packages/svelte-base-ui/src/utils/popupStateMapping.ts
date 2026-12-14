import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import { transitionStatusMapping } from '../internals/stateAttributesMapping.js';

export const popupStateMapping: StateAttributesMapping<{
  open?: boolean;
  anchorHidden?: boolean;
  nested?: boolean;
  instant?: string | boolean | undefined;
}> = {
  open(value) {
    return value ? { 'data-open': '' } : { 'data-closed': '' };
  },
  anchorHidden(value) {
    return value ? { 'data-anchor-hidden': '' } : null;
  },
  nested(value) {
    return value ? { 'data-nested': '' } : null;
  },
  instant(value) {
    if (value === true) {
      return { 'data-instant': '' };
    }
    if (typeof value === 'string' && value.length > 0) {
      return { 'data-instant': value };
    }
    return null;
  },
};

export const popupTransitionStateMapping: StateAttributesMapping<Record<string, any>> = {
  ...popupStateMapping,
  ...transitionStatusMapping,
};

export const triggerOpenStateMapping: StateAttributesMapping<{ open: boolean }> = {
  open(value) {
    return value ? { 'data-popup-open': '' } : null;
  },
};

export const pressableTriggerOpenStateMapping: StateAttributesMapping<{ open: boolean }> = {
  open(value) {
    return value ? { 'data-popup-open': '', 'data-pressed': '' } : null;
  },
};

export const popupViewportStateMapping: StateAttributesMapping<{
  activationDirection?: string | undefined;
  transitioning?: boolean;
  instant?: string | undefined;
}> = {
  activationDirection(value) {
    return value ? { 'data-activation-direction': value } : null;
  },
  transitioning(value) {
    return value ? { 'data-transitioning': '' } : null;
  },
  instant(value) {
    return value ? { 'data-instant': value } : null;
  },
};
