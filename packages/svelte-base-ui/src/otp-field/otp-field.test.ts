import { describe } from 'vitest';
import { OTPField } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<OTPField />', () => {
  describeConformance(OTPField.Root, () => ({
    refInstanceof: HTMLDivElement,
    componentProps: { length: 4 },
  }));
});
