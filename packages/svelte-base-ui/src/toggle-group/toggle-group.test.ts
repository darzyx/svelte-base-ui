import { describe } from 'vitest';
import { ToggleGroup } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<ToggleGroup />', () => {
  describeConformance(ToggleGroup, () => ({
    refInstanceof: HTMLDivElement,
  }));
});
