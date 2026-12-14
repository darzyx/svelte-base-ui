import { describe } from 'vitest';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';

describe('<Combobox.Arrow />', () => {
  describeConformance(Combobox.Arrow, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-positioner' },
    skipHydration: true, // Portal does not render on SSR
  }));
});
