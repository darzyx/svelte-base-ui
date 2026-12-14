import { describe } from 'vitest';
import { Toast } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';

describe('<Toast.Portal />', () => {
  describeConformance(Toast.Portal, () => ({
    refInstanceof: HTMLDivElement,
    skipHydration: true,
  }));
});
