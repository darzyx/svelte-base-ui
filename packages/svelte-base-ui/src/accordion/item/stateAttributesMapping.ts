import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
import { collapsibleOpenStateMapping } from '../../utils/collapsibleOpenStateMapping.js';
import type { AccordionItemState, AccordionPanelState } from '../types.js';

export const accordionStateAttributesMapping: StateAttributesMapping<
  AccordionItemState & Partial<Pick<AccordionPanelState, 'transitionStatus'>>
> = {
  ...collapsibleOpenStateMapping,
  index: (value) => ({ 'data-index': String(value) }),
  ...transitionStatusMapping,
  value: () => null,
};
