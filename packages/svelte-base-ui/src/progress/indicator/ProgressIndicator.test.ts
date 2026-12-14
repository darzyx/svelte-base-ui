import { describe } from 'vitest';
import { Progress } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Progress.Indicator />', () => {
  describeConformance(Progress.Indicator, () => ({
    wrapper: Progress.Root,
    wrapperProps: { value: 40 },
    refInstanceof: window.HTMLDivElement,
  }));
});
