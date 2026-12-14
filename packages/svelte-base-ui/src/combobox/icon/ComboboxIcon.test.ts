import { describe } from 'vitest';
import { Combobox } from '../index.js';
import { describeConformance } from '../../test/describeConformance.js';
import ComboboxConformanceWrapper from '../__fixtures__/ComboboxConformanceWrapper.svelte';

describe('<Combobox.Icon />', () => {
  describeConformance(Combobox.Icon, () => ({
    refInstanceof: window.HTMLSpanElement,
    wrapper: ComboboxConformanceWrapper,
    wrapperProps: { mode: 'root-open' },
  }));
});
