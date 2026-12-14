import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { fieldValidityMapping } from '../../internals/field-constants/index.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
import type { RadioIndicatorState, RadioRootState } from '../types.js';

export const stateAttributesMapping: StateAttributesMapping<
  RadioRootState & Partial<Pick<RadioIndicatorState, 'transitionStatus'>>
> = {
  checked(value) {
    return value ? { 'data-checked': '' } : { 'data-unchecked': '' };
  },
  ...fieldValidityMapping,
  ...transitionStatusMapping,
};
