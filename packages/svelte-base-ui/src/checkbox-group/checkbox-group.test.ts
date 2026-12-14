import { describe } from 'vitest';
import { CheckboxGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<CheckboxGroup />', () => {
  describeConformance(CheckboxGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));
});
