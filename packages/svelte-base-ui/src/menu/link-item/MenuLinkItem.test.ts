import { afterEach, describe } from 'vitest';
import { cleanup } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';

describe('<Menu.LinkItem />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.LinkItem, () => ({
    refInstanceof: window.HTMLAnchorElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'popup' },
    skipHydration: true,
  }));
});
