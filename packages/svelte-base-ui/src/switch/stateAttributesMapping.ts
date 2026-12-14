import type { SwitchRootState } from './root/SwitchRootContext.svelte.js';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import { fieldValidityMapping } from '../internals/field-constants/index.js';
import * as SwitchRootDataAttributes from './root/SwitchRootDataAttributes.js';

export const stateAttributesMapping: StateAttributesMapping<SwitchRootState> = {
  ...fieldValidityMapping,
  checked(value): Record<string, string> {
    if (value) {
      return { [SwitchRootDataAttributes.checked]: '' };
    }
    return { [SwitchRootDataAttributes.unchecked]: '' };
  },
};
