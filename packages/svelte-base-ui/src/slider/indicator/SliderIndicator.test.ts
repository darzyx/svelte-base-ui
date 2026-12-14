import { describe } from 'vitest';
import { Slider } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Slider.Indicator />', () => {
  describeConformance(Slider.Indicator, () => ({
    wrapper: Slider.Root,
    refInstanceof: window.HTMLDivElement,
  }));
});
