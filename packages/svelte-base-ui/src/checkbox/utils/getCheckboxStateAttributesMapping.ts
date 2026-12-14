import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { fieldValidityMapping } from '../../internals/field-constants/index.js';
import type { CheckboxRootState } from '../types.js';

export function getCheckboxStateAttributesMapping(
  state: CheckboxRootState,
): StateAttributesMapping<CheckboxRootState> {
  return {
    checked(value) {
      if (state.indeterminate) {
        return null;
      }
      return value ? { 'data-checked': '' } : { 'data-unchecked': '' };
    },
    ...fieldValidityMapping,
  };
}
