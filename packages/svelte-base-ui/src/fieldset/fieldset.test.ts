import { describe } from 'vitest';
import { Fieldset } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Fieldset />', () => {
  describeConformance(Fieldset.Root, () => ({
    refInstanceof: HTMLFieldSetElement,
  }));
});
