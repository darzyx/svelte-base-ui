import { describe } from 'vitest';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';

describe('<NavigationMenu.Viewport />', () => {
  describeConformance(NavigationMenu.Viewport, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'root' },
  }));
});
