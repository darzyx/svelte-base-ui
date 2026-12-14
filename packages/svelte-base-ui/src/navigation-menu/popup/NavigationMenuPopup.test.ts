import { describe } from 'vitest';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';

describe('<NavigationMenu.Popup />', () => {
  describeConformance(NavigationMenu.Popup, () => ({
    refInstanceof: window.HTMLElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'positioner', value: 'test' },
    skipHydration: true, // Rendered inside FloatingPortal (client-only mount)
  }));
});
