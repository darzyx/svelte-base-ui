import { describe } from 'vitest';
import { ScrollArea } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<ScrollArea />', () => {
  describeConformance(ScrollArea.Root, () => ({
    refInstanceof: HTMLDivElement,
  }));
});
