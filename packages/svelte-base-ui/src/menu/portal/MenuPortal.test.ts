import { afterEach, describe } from 'vitest';
import { cleanup } from '@testing-library/svelte';
import { Menu } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import MenuConformanceWrapper from '../__fixtures__/MenuConformanceWrapper.svelte';

describe('<Menu.Portal />', () => {
  afterEach(() => {
    cleanup();
  });

  describeConformance(Menu.Portal, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: MenuConformanceWrapper,
    wrapperProps: { mode: 'root' },
    skipHydration: true,
  }));
});
