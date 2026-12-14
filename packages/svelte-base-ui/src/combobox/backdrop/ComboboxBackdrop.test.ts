import { describe } from 'vitest';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';

describe('<Combobox.Backdrop />', () => {
  describeConformance(Combobox.Backdrop, () => ({
    refInstanceof: window.HTMLDivElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-portal' },
    skipHydration: true, // Portal does not render on SSR
  }));
});
