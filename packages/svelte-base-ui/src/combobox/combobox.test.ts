import { describe } from 'vitest';
import { Combobox } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Combobox />', () => {
  describeConformance(Combobox.Input, () => ({
    refInstanceof: HTMLInputElement,
    wrapper: Combobox.Root,
  }));
});
