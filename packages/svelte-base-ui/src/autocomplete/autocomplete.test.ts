import { describe } from 'vitest';
import { Autocomplete } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Autocomplete />', () => {
  describeConformance(Autocomplete.Input, () => ({
    refInstanceof: HTMLInputElement,
    wrapper: Autocomplete.Root,
  }));
});
