import { describe } from 'vitest';
import { Input } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Input />', () => {
  describeConformance(Input, () => ({
    refInstanceof: HTMLInputElement,
  }));
});
