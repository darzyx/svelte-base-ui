import { describe } from 'vitest';
import { NavigationMenu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import NavMenuWrapper from '../__fixtures__/NavMenuWrapper.svelte';

describe('<NavigationMenu.Portal />', () => {
  describeConformance(NavigationMenu.Portal, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: NavMenuWrapper,
    wrapperProps: { mode: 'root', value: 'item' },
    skipHydration: true, // FloatingPortal intentionally renders nothing on SSR
  }));
});
