import { describe } from 'vitest';
import { Toggle } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Toggle />', () => {
  describeConformance(Toggle, () => ({
    refInstanceof: HTMLButtonElement,
    isButtonLike: true,
  }));
});
