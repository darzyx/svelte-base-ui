import { describe } from 'vitest';
import { Select } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Select />', () => {
  describeConformance(Select.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Select.Root,
    isButtonLike: true,
  }));
});
