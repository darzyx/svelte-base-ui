import { describe } from 'vitest';
import { Meter } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Meter.Track />', () => {
  describeConformance(Meter.Track, () => ({
    wrapper: Meter.Root,
    wrapperProps: { value: 30 },
    refInstanceof: window.HTMLDivElement,
  }));
});
