import { describe } from 'vitest';
import { ContextMenu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<ContextMenu />', () => {
  describeConformance(ContextMenu.Trigger, () => ({
    refInstanceof: HTMLDivElement,
    wrapper: ContextMenu.Root,
  }));
});
