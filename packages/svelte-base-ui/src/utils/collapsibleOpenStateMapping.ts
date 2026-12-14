import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';

export const triggerOpenStateMapping: StateAttributesMapping<{ open: boolean }> = {
  open(value) {
    return value ? { 'data-panel-open': '' } : null;
  },
};

export const collapsibleOpenStateMapping: StateAttributesMapping<{ open: boolean }> = {
  open(value) {
    return value ? { 'data-open': '' } : { 'data-closed': '' };
  },
};
