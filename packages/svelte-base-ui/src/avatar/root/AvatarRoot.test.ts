import { describe } from 'vitest';
import { Avatar } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Avatar.Root />', () => {
  describeConformance(Avatar.Root, () => ({
    refInstanceof: window.HTMLSpanElement,
  }));
});
