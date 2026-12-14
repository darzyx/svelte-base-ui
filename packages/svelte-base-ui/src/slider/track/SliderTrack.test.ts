import { describe } from 'vitest';
import { Slider } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Slider.Track />', () => {
  describeConformance(Slider.Track, () => ({
    wrapper: Slider.Root,
    refInstanceof: window.HTMLDivElement,
  }));
});
