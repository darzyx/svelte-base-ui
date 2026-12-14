import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { TabsRootState } from '../types.js';

export const tabsStateAttributesMapping: StateAttributesMapping<TabsRootState> = {
  tabActivationDirection: (dir) => ({
    'data-activation-direction': dir,
  }),
};
