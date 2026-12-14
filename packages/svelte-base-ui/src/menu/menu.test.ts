import { describe } from 'vitest';
import { Menu } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Menu />', () => {
  describeConformance(Menu.Trigger, () => ({
    refInstanceof: HTMLButtonElement,
    wrapper: Menu.Root,
    isButtonLike: true,
  }));
});
