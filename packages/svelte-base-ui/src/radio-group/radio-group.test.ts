import { describe } from 'vitest';
import { RadioGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<RadioGroup />', () => {
  describeConformance(RadioGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));
});
