import { describe } from 'vitest';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';

describe('<NavigationMenu.Item />', () => {
  describeConformance(NavigationMenu.Item, () => ({
    refInstanceof: window.HTMLLIElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'root' },
  }));
});
