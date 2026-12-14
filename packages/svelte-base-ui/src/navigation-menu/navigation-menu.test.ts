import { describe } from 'vitest';
import { NavigationMenu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<NavigationMenu />', () => {
  describeConformance(NavigationMenu.Root, () => ({
    refInstanceof: HTMLElement,
  }));
});
