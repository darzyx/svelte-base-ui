import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { ProgressRootState, ProgressStatus } from '../types.js';

export const progressStateAttributesMapping: StateAttributesMapping<ProgressRootState> = {
  status(value: ProgressStatus): Record<string, string> | null {
    if (value === 'complete') return { 'data-complete': '' };
    if (value === 'indeterminate') return { 'data-indeterminate': '' };
    if (value === 'progressing') return { 'data-progressing': '' };
    return null;
  },
};
