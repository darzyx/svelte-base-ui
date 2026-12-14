import { describe } from 'vitest';
import { Progress } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Progress.Track />', () => {
  describeConformance(Progress.Track, () => ({
    wrapper: Progress.Root,
    wrapperProps: { value: 40 },
    refInstanceof: window.HTMLDivElement,
  }));
});
