import { describe } from 'vitest';
import { Menubar } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Menubar />', () => {
  describeConformance(Menubar, () => ({
    refInstanceof: HTMLDivElement,
  }));
});
